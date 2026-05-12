import mqtt from "mqtt"
import {InfluxDB, Point} from "@influxdata/influxdb-client"
import * as dotenv from "dotenv"

dotenv.config()
const {
    MQTT_URL,
    INFLUX_URL,
    INFLUX_TOKEN,
    INFLUX_ORG,
    INFLUX_BUCKET
} = process.env

const clientId = "INGESTOR"

// ініціалізація клієнта
const influxDB = new InfluxDB({
    url: INFLUX_URL!,
    token: INFLUX_TOKEN!
})

const writeApi = influxDB.getWriteApi(INFLUX_ORG!, INFLUX_BUCKET!, "ms")
const mqttClient = mqtt.connect(MQTT_URL!, {
    clientId: clientId,
    clean: true // Брокер видалятиме підписки та незавершені повідомлення при відключенні //!
})

// Підключення до MQTT
mqttClient.on("connect", () => {
    console.log("Ingestor: Connected to MQTT broker!")
    mqttClient.subscribe(
        "sensor/data",
        err => {
            if (!err) {
                console.log("Ін'єктор підписався на sensor/data (MQTT)")
            }
        }
    )
})

// Обробка повідомлень
mqttClient.on("message", (topic, message) => {
    const payload = message.toString()
    if (topic == "sensor/data") {
        try {
            const data = JSON.parse(payload)

            if(data.status == "offline"){
                console.log("Контролер не в мережі (офлайн)")
                return
            }
            const point = new Point("sensor-data")
                .tag("deviceId", "esp32")
                .floatField("solar_v", data.solar?.v || 0)
                .floatField("solar_i", data.solar?.i || 0)
                .floatField("charge_v", data.charge?.v || 0)
                .floatField("charge_i", data.charge?.i || 0)
                .floatField("discharge_v", data.discharge?.v || 0)
                .floatField("discharge_i", data.discharge?.i || 0)
                .floatField("solar_p", (data.solar?.v || 0) * (data.solar?.i || 0))
                .floatField("charge_p", (data.charge?.v || 0) * (data.charge?.i || 0))
                .floatField("discharge_p", (data.discharge?.v || 0) * (data.discharge?.i || 0))
                .floatField("battery_charge", data.battery?.charge || 0)
                .timestamp(new Date(data.timestamp))

            // Write device data if needed, or just specific device fields
            if (data.devices) {
                Object.keys(data.devices).forEach(devId => {
                    point.floatField(`${devId}_v`, data.devices[devId].v);
                    point.floatField(`${devId}_i`, data.devices[devId].i);
                    point.floatField(`${devId}_p`, data.devices[devId].v * data.devices[devId].i);
                });
            }

            // Збереження даних в InfluxDB
            writeApi.writePoint(point)

            // Лог
            console.log(new Date(data.timestamp).toLocaleString("uk-UA"), "Solar P:", (data.solar?.v * data.solar?.i || 0).toFixed(1), "Load P:", (data.discharge?.v * data.discharge?.i || 0).toFixed(1))
        } catch (error) {
            console.error("Помилка парсингу:", error instanceof Error ? error.message : error)
            console.error("Payload:", payload)
        }
    }
})

mqttClient.on("error", err => {
    console.error("MQTT Error: ", err.message)
})

// При перериванні програми (Ctrl+C) виконується наступне:
process.on("SIGINT", () => {
    console.log("Зупинка ін'єктора")
    writeApi.close()
        .then(() => {
            console.log("Запис в InfluxDB припинено, з'єднання завершено")
            process.exit(0)
        })
        .catch(err => {
            console.error("Проблема під час завершення з'єднання в InfluxDB", err)
            process.exit(1)
        })
})