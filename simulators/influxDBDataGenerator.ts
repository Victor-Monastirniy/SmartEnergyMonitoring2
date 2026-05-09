// @ts-ignore
import * as fs from 'fs';

/**
 * Генерує сонячну генерацію (0 вночі, синусоїда вдень)
 */
function getSolarPower(date: Date): number {
    const hour = date.getHours() + date.getMinutes() / 60;
    if (hour < 6 || hour > 20) return 0;
    const maxPower = 500;
    return maxPower * Math.sin((Math.PI * (hour - 6)) / 14) + (Math.random() * 10);
}

function generateFullInfluxCSV(startTime: Date, endTime: Date, intervalSeconds: number) {
    const deviceId = "esp32";
    const measurement = "sensor-data";

    // Заголовки з твого файлу
    let csv = `#group,false,false,true,true,false,false,true,true,true\n`;
    csv += `#datatype,string,long,dateTime:RFC3339,dateTime:RFC3339,dateTime:RFC3339,double,string,string,string\n`;
    csv += `#default,mean,,,,,,,,\n`;
    csv += `,result,table,_start,_stop,_time,_value,_field,_measurement,deviceId\n`;

    const sIso = startTime.toISOString();
    const eIso = endTime.toISOString();
    let curr = new Date(startTime);
    let battery = 85.0;

    const rows: string[] = [];

    while (curr <= endTime) {
        const t = curr.toISOString();
        const solarP = getSolarPower(curr);

        // Логіка заряду/розряду
        battery = solarP > 100 ? Math.min(100, battery + 0.01) : Math.max(10, battery - 0.01);

        // Список полів з твого CSV
        const fields = [
            { id: 0,  f: "battery_charge", v: battery },
            { id: 1,  f: "charge_i",       v: solarP > 0 ? 5.0 + Math.random() : 0 },
            { id: 2,  f: "charge_p",       v: solarP * 0.9 },
            { id: 3,  f: "charge_v",       v: 27.5 + Math.random() * 0.5 },
            { id: 4,  f: "dev1_i",         v: 0.7 + Math.random() * 0.2 },
            { id: 5,  f: "dev1_p",         v: 160 + Math.random() * 20 },
            { id: 6,  f: "dev1_v",         v: 230 },
            { id: 7,  f: "dev2_i",         v: 1.5 + Math.random() * 0.3 },
            { id: 8,  f: "dev2_p",         v: 350 + Math.random() * 40 },
            { id: 9,  f: "dev2_v",         v: 230 },
            { id: 10, f: "dev3_i",         v: 1.8 + Math.random() * 0.4 },
            { id: 11, f: "dev3_p",         v: 10 + Math.random() * 2 },
            { id: 12, f: "dev3_v",         v: 5 },
            { id: 13, f: "discharge_i",    v: 10.5 + Math.random() },
            { id: 14, f: "discharge_p",    v: 280 + Math.random() * 30 },
            { id: 15, f: "discharge_v",    v: 26.8 + Math.random() },
            { id: 16, f: "solar_i",        v: solarP / 30 },
            { id: 17, f: "solar_p",        v: solarP },
            { id: 18, f: "solar_v",        v: solarP > 0 ? 35 + Math.random() * 5 : 0 }
        ];

        fields.forEach(field => {
            rows.push(`,,${field.id},${sIso},${eIso},${t},${field.v.toFixed(14)},${field.f},${measurement},${deviceId}`);
        });

        curr = new Date(curr.getTime() + intervalSeconds * 1000);
    }

    csv += rows.join('\n');
    fs.writeFileSync('./data_simulated/generated_query_04_2026.csv', csv);
    console.log(`Створено файл з ${rows.length} записами.`);
}

// Генерація за останню добу з кроком 10 секунд
const end = new Date();
const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
generateFullInfluxCSV(start, end, 10);