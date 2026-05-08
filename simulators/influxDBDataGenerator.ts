// @ts-ignore
import * as fs from 'fs';

interface SensorData {
    time: Date;
    batteryCharge: number;
    solarPower: number;
    deviceId: string;
}

/**
 * Генерує значення сонячної генерації залежно від години.
 * Повертає 0 вночі та синусоїдальне значення вдень.
 */
function getSolarPower(date: Date): number {
    const hour = date.getHours() + date.getMinutes() / 60;
    const sunrise = 6;
    const sunset = 20;

    if (hour < sunrise || hour > sunset) {
        return 0;
    }

    // Розрахунок потужності як синусоїди з піком у 500 Вт
    const maxPower = 500;
    const peak = (sunrise + sunset) / 2;
    const range = sunset - sunrise;

    // sin від 0 до PI
    const power = maxPower * Math.sin((Math.PI * (hour - sunrise)) / range);
    return Math.max(0, power + (Math.random() * 20 - 10)); // Додаємо трохи шуму
}

function generateInfluxCSV(startTime: Date, endTime: Date, intervalSeconds: number) {
    const deviceId = "esp32";
    const measurement = "sensor-data";

    // Заголовки
    let csvContent = `#group,false,false,true,true,false,false,true,true,true\n`;
    csvContent += `#datatype,string,long,dateTime:RFC3339,dateTime:RFC3339,dateTime:RFC3339,double,string,string,string\n`;
    csvContent += `#default,mean,,,,,,,,\n`;
    csvContent += `,result,table,_start,_stop,_time,_value,_field,_measurement,deviceId\n`;

    const startIso = startTime.toISOString();
    const stopIso = endTime.toISOString();

    let currentTime = new Date(startTime);
    let currentBattery = 85.0; // Початковий заряд

    const rows: string[] = [];

    while (currentTime <= endTime) {
        const timeIso = currentTime.toISOString();
        const solarP = getSolarPower(currentTime);

        // Проста логіка батареї: якщо є сонце - заряджається, якщо ні - розряджається
        if (solarP > 100) {
            currentBattery = Math.min(100, currentBattery + 0.05);
        } else {
            currentBattery = Math.max(0, currentBattery - 0.02);
        }

        // Рядок для battery_charge (таблиця 0)
        rows.push(`,,0,${startIso},${stopIso},${timeIso},${currentBattery.toFixed(14)},battery_charge,${measurement},${deviceId}`);

        // Рядок для solar_p (таблиця 17, як у твоєму прикладі)
        rows.push(`,,17,${startIso},${stopIso},${timeIso},${solarP.toFixed(14)},solar_p,${measurement},${deviceId}`);

        currentTime = new Date(currentTime.getTime() + intervalSeconds * 1000);
    }

    csvContent += rows.join('\n');
    fs.writeFileSync('./data_simulated/generated_query.csv', csvContent);
    console.log('Файл generated_query.csv успішно створено!');
}

// Налаштування періоду: наприклад, за останні 24 години
const now = new Date();
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

generateInfluxCSV(yesterday, now, 10); // Інтервал 10 секунд