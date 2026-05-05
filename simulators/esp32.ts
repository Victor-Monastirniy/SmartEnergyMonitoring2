import mqtt from "mqtt"
import * as dotenv from "dotenv"

dotenv.config()
const {BROKER_URL, CLIENT_ID} = process.env

const PUBLISH_INTERVAL_MS = 2000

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
            const i = (10 + Math.random() * 3).toFixed(2)
        const u = (220 + Math.random() * 10).toFixed(2)

        const solarV = Number((150 + Math.random() * 10).toFixed(1));
        const solarI = Number((2.0 + Math.random() * 1.5).toFixed(2));

        const payload = {
            timestamp: timestamp,
            solar: { v: solarV, i: solarI },
            i: i,
            u: u
        }
        // Надсилання (публікування) даних
        client.publish(
            "sensor/data",
            JSON.stringify(payload),
            {qos:1}
        )

        // Логування:
        console.log(`Відправлено: напруга ${u} В, струм ${i} А`)
    }, PUBLISH_INTERVAL_MS) // Надсилаємо дані кожні PUBLISH_INTERVAL_MS мілісекунд
})

client.on("error", err => {
    console.log("MQTT помилка:", err)
})