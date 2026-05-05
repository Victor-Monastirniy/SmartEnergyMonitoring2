import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface VAGraphProps {
    title: string;
    data: any[];
    vKey: string; // ключ для напруги (V)
    iKey: string; // ключ для струму (A)
    vColor: string;
    iColor: string;
    icon: string;
}

const VAGraph: React.FC<VAGraphProps> = ({ title, data, vKey, iKey, vColor, iColor, icon }) => {
    return (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 w-full flex flex-col items-center">
            <div className="flex items-center gap-2 mb-6 w-full justify-start">
                <span className="text-xl">{icon}</span>
                <h3 className="text-xl font-bold text-slate-800">{title}: V & A</h3>
            </div>

            <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {/* Додано відступи для правильного відображення обох осей */}
                    <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <defs>
                            <linearGradient id={`colorV-${vKey}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={vColor} stopOpacity={0.3}/>
                                <stop offset="95%" stopColor={vColor} stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id={`colorI-${iKey}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={iColor} stopOpacity={0.3}/>
                                <stop offset="95%" stopColor={iColor} stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis
                            dataKey="time"
                            axisLine={false}
                            tickLine={false}
                            tick={{fill: '#94a3b8', fontSize: 10}}
                            minTickGap={30}
                        />

                        {/* Ліва вісь для Напруги (V) — адаптивна */}
                        <YAxis
                            yAxisId="right"
                            orientation="right"
                            axisLine={false}
                            tickLine={false}
                            tick={{fill: vColor, fontSize: 12, fontWeight: 'bold'}}
                            domain={['auto', 'auto']} // Автоматичний масштаб навколо значень
                            width={35}
                        />

                        {/* Права вісь для Струму (A) — адаптивна */}
                        <YAxis
                            yAxisId="left"
                            orientation="left"
                            axisLine={false}
                            tickLine={false}
                            tick={{fill: iColor, fontSize: 12, fontWeight: 'bold'}}
                            domain={['auto', 'auto']} // Автоматичний масштаб навколо значень
                            width={35}
                        />

                        <Tooltip
                            contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="bottom" height={36} iconType="circle"/>

                        <Area
                            yAxisId="left" // Прив'язка до лівої осі
                            type="monotone"
                            dataKey={vKey}
                            name="Voltage (V)"
                            stroke={vColor}
                            strokeWidth={3}
                            fillOpacity={1}
                            fill={`url(#colorV-${vKey})`}
                            animationDuration={300}
                        />
                        <Area
                            yAxisId="right" // Прив'язка до правої осі[cite: 4]
                            type="monotone"
                            dataKey={iKey}
                            name="Current (A)"
                            stroke={iColor}
                            strokeWidth={3}
                            fillOpacity={1}
                            fill={`url(#colorI-${iKey})`}
                            animationDuration={300}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default VAGraph;