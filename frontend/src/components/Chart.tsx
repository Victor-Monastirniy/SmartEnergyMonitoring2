import React, { useState, useEffect } from 'react';
import {
    AreaChart, Area, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid
} from 'recharts';

// Тип для наших даних
interface DataPoint {
    time: string;
    u: number;
}

export const VoltageChart = ({ newValue }: { newValue?: number }) => {
    const [data, setData] = useState<DataPoint[]>([]);

    // Імітація або отримання нових даних
    useEffect(() => {
        const updateData = (val: number) => {
            const now = new Date();
            const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;

            setData(prevData => {
                const newData = [...prevData, { time: timeStr, u: val }];
                // Тримаємо в пам'яті лише останні 20 точок (як вікно на Binance)
                if (newData.length > 20) return newData.slice(1);
                return newData;
            });
        };

        // Якщо передано нове значення з MQTT
        if (newValue !== undefined) {
            updateData(newValue);
        }
    }, [newValue]);

    return (
        <div className="h-[400px] w-full bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h3 className="text-slate-400 text-sm font-medium uppercase tracking-wider">Напруга мережі</h3>
                    <p className="text-white text-3xl font-bold font-mono">
                        {data.length > 0 ? data[data.length - 1].u : '---'} <span className="text-lg text-slate-500 text-normal">V</span>
                    </p>
                </div>
                <div className="flex gap-2">
                    <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-emerald-500 text-xs font-bold tracking-tighter uppercase text-center mt-[-1.5px]">Live</span>
                </div>
            </div>

            <ResponsiveContainer width="100%" height="70%">
                <AreaChart data={data}>
                    <defs>
                        <linearGradient id="colorU" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis
                        dataKey="time"
                        stroke="#475569"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        domain={[180, 250]}
                        stroke="#475569"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `${val}V`}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }}
                        itemStyle={{ color: '#f59e0b' }}
                    />
                    <Area
                        isAnimationActive={false} // Важливо для Real-time: прибираємо затримку анімації
                        type="monotone"
                        dataKey="u"
                        stroke="#f59e0b"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorU)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};