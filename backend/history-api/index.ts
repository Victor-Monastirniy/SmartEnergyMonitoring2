import express from 'express';
import cors from 'cors';
import { InfluxDB } from '@influxdata/influxdb-client';
import * as dotenv from 'dotenv';

dotenv.config();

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

app.get('/api/history', async (req, res) => {
    try {
        const range = (req.query.range as string) || '1h';
        const window = req.query.window as string;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : null;

        let query = '';
        if (limit) {
            query = `
                from(bucket: "${INFLUX_BUCKET}")
                    |> range(start: 0)
                    |> filter(fn: (r) => r["_measurement"] == "sensor-data")
                    |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
                    |> drop(columns: ["_start", "_stop", "_measurement", "deviceId"])
                    |> sort(columns: ["_time"], desc: true)
                    |> limit(n: ${limit})
                    |> sort(columns: ["_time"], desc: false)
            `;
        } else {
            const startRange = range === 'all' ? '0' : `-${range}`;
            const windowClause = window ? `|> aggregateWindow(every: ${window}, fn: mean, createEmpty: false)` : '';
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
        queryApi.queryRows(query, {
            next(row, tableMeta) {
                result.push(tableMeta.toObject(row));
            },
            error(error) {
                console.error(error);
                res.status(500).json({ error: 'Query failed' });
            },
            complete() {
                // Rename _time to time for frontend compatibility
                const formatted = result.map(r => {
                    const { _time, ...rest } = r;
                    return {
                        time: _time,
                        ...rest
                    };
                });
                res.json(formatted);
            },
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.listen(PORT, () => {
    console.log(`History API listening on port ${PORT}`);
});