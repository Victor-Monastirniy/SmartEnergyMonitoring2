import mqtt from "mqtt"
import * as dotenv from "dotenv"

dotenv.config()
const {BROKER_URL, CLIENT_ID} = process.env

const PUBLISH_INTERVAL_MS = 2000

// Створення mqtt клієнта
const client = mqtt.connect(
    BROKER_URL!,
    {
        clientId: CLIENT_ID,
        clean: true,
        connectTimeout: 4000,
        will: {
            topic: "sensor/data",
            payload: Buffer.from(JSON.stringify({status: "offline"})),
            qos: 1,
            retain: true
        }
    }
)

client.on("connect", () => {
    console.log(`${CLIENT_ID} connected to MQTT broker!`)
    setInterval(() => {
        // Генерація даних
        const timestamp = Date.now()
        
        // Solar Generation
        const solarV = Number((150 + Math.random() * 10).toFixed(1));
        const solarI = Number((2.0 + Math.random() * 1.5).toFixed(2));
        
        // Battery / MPPT
        const chargeV = Number((27 + Math.random() * 1).toFixed(2));
        const chargeI = Number((5 + Math.random() * 5).toFixed(2));
        
        // Discharge / Main Load
        const dischargeV = Number((26 + Math.random() * 1).toFixed(2));
        const dischargeI = Number((8 + Math.random() * 4).toFixed(2));
        
        const batteryCharge = 82 + (Math.random() * 5); // %

        // Споживачі (тут для виду - 3 пристрої)
        const devices = {
            dev1: { v: 230, i: Number((0.5 + Math.random() * 0.5).toFixed(2)) },
            dev2: { v: 230, i: Number((1.2 + Math.random() * 0.8).toFixed(2)) },
            dev3: { v: 5, i: Number((1.0 + Math.random() * 2.0).toFixed(2)) }
        };

        const payload = {
            status: "online",
            timestamp: timestamp,
            solar: { v: solarV, i: solarI },
            charge: { v: chargeV, i: chargeI },
            discharge: { v: dischargeV, i: dischargeI },
            battery: { charge: batteryCharge },
            devices: devices
        }
        // Надсилання (публікування) даних
        client.publish(
            "sensor/data",
            JSON.stringify(payload),
            {qos:1}
        )

        // Логування:
        console.log(`Відправлено: Solar ${solarV}V, Load ${payload.discharge.i}A, Battery ${batteryCharge.toFixed(1)}%`)
    }, PUBLISH_INTERVAL_MS) // Надсилаємо дані кожні PUBLISH_INTERVAL_MS мілісекунд
})

client.on("error", err => {
    console.log("MQTT помилка:", err)
})