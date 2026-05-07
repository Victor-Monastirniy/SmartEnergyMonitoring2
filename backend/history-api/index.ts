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
        const window = (req.query.window as string) || '1m';

        // Flux query to get all fields and pivot them
        const query = `
            from(bucket: "${INFLUX_BUCKET}")
                |> range(start: -${range})
                |> filter(fn: (r) => r["_measurement"] == "sensor-data")
                |> aggregateWindow(every: ${window}, fn: mean, createEmpty: false)
                |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
                |> sort(columns: ["_time"])
        `;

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
                    const { _time, _start, _stop, _measurement, deviceId, ...rest } = r;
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