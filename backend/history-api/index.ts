import express from 'express';
import cors from 'cors';
import { InfluxDB } from '@influxdata/influxdb-client';
import * as dotenv from 'dotenv';

dotenv.config(); // Беремо секретні дані з .env

const app = express();
app.use(cors());
app.use(express.json());

const {
    INFLUX_URL,
    INFLUX_TOKEN,
    INFLUX_ORG,
    INFLUX_BUCKET,
    PORT = 3000
} = process.env;

const influxDB = new InfluxDB({ url: INFLUX_URL!, token: INFLUX_TOKEN! });
const queryApi = influxDB.getQueryApi(INFLUX_ORG!);

// Обробник запитів на отримання історичних даних
app.get('/api/history', async (req, res) => {
    console.log(`Incoming request: ${req.url}`);
    try {
        // параметри запитів до influxDB
        const range = (req.query.range as string) || '1h';
        const window = req.query.window as string;
        const offset = req.query.offset as string;
        const start = req.query.start as string;
        const end = req.query.end as string;

        let query = '';
        if (start && end) {
            console.log("START&END category")
            const windowClause = window ? `|> aggregateWindow(every: ${window}, fn: mean, createEmpty: false ${offset ? ", offset: "+ offset:""})` : '';
            query = `
                from(bucket: "${INFLUX_BUCKET}")
                    |> range(start: time(v: "${start}"), stop: time(v: "${end}"))
                    |> filter(fn: (r) => r["_measurement"] == "sensor-data")
                    ${windowClause}
                    |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
                    |> drop(columns: ["_start", "_stop", "_measurement", "deviceId"])
                    |> sort(columns: ["_time"])
            `;
        } else {
            console.log("ELSE category")
            const startRange = range === 'all' ? '0' : `-${range}`;
            const windowClause = window ? `|> aggregateWindow(every: ${window}, fn: mean, createEmpty: false ${offset ? ", offset: "+ offset:""})` : '';
            query = `
                from(bucket: "${INFLUX_BUCKET}")
                    |> range(start: ${startRange})
                    |> filter(fn: (r) => r["_measurement"] == "sensor-data")
                    ${windowClause}
                    |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
                    |> drop(columns: ["_start", "_stop", "_measurement", "deviceId"])
                    |> sort(columns: ["_time"])
            `;
        }

        const result: any[] = [];
        let isResponded = false;

        queryApi.queryRows(query, {
            next(row, tableMeta) {
                result.push(tableMeta.toObject(row));
            },
            error(error) {
                console.error("Query error:", error);
                if (!isResponded) {
                    isResponded = true;
                    res.status(500).json({ error: 'Query failed', details: error.message });
                }
            },
            complete() {
                // Переназиваю _time на time для сумісності з фронтендом (згідно з старндартами розробки щодо _полів)
                const formatted = result.map(r => {
                    const { _time, ...rest } = r;
                    return {
                        time: _time,
                        ...rest
                    };
                });
                if (!isResponded) {
                    isResponded = true;
                    res.json(formatted);
                }
            },
        });
    } catch (error: any) {
        console.error("Internal error:", error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
});

// Endpoint to check ingestor status
app.get('/api/status', async (req, res) => {
    try {
        const query = `
            from(bucket: "${INFLUX_BUCKET}")
                |> range(start: -24h)
                |> filter(fn: (r) => r["_measurement"] == "sensor-data")
                |> last()
        `;

        let lastRecord: any = null;
        queryApi.queryRows(query, {
            next(row, tableMeta) {
                lastRecord = tableMeta.toObject(row);
            },
            error(error) {
                console.error("Status check error:", error);
                res.status(500).json({ status: 'error', errorDetails: "Помилка отримання даних з бази даних. Перевірте базу даних!" });
            },
            complete() {
                if (lastRecord) {
                    const lastTime = new Date(lastRecord._time).getTime();
                    const now = Date.now();
                    const diff = (now - lastTime) / 1000; // seconds

                    // If data was received in the last 70 seconds, it's active
                    const isActive = diff <= 70;

                    res.json({
                        status: isActive ? 'active' : 'waiting',
                        lastRecordTime: lastRecord._time,
                        secondsSinceLastRecord: diff
                    });
                } else {
                    res.json({
                        status: 'waiting',
                        lastRecordTime: null,
                        secondsSinceLastRecord: null,
                        message: 'Останній запис даних в базу був більше 24-х годин тому.'
                    });
                }
            },
        });
    } catch (error: any) {
        console.error("Internal error in status check:", error);
        res.status(500).json({ error: 'Internal server error', errorDetails: "Помилка виконання запиту до сервера!" });
    }
});

// Запуск АРІ
app.listen(PORT, () => {
    console.log(`History API listening on port ${PORT}`);
});