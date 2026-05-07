import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const AnalyticsPage = () => {
    const { type } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState([]);
    const [range, setRange] = useState('1h');
    const [loading, setLoading] = useState(false);
    const [hiddenKeys, setHiddenKeys] = useState<Record<string, boolean>>({});

    const toggleKey = (e: any) => {
        const { dataKey } = e;
        setHiddenKeys(prev => ({ ...prev, [dataKey]: !prev[dataKey] }));
    };

    const configs: any = {
        solar: { title: 'Solar', v: 'solar_v', i: 'solar_i', colorV: '#f59e0b', colorI: '#10b981' },
        charge: { title: 'MPPT Charge', v: 'charge_v', i: 'charge_i', colorV: '#3b82f6', colorI: '#8b5cf6' },
        discharge: { title: 'System Load', v: 'discharge_v', i: 'discharge_i', colorV: '#ef4444', colorI: '#6366f1' },
        production: { title: 'Energy Production vs Usage', v: 'solar_p', i: 'discharge_p', colorV: '#f59e0b', colorI: '#f43f5e', vName: 'Solar (W)', iName: 'Load (W)', unitV: 'Watts', unitI: 'Watts' },
    };
    const config = configs[type || 'solar'];

    useEffect(() => {
        setLoading(true);
        const win = range === '15m' ? '10s' : range === '24h' ? '15m' : range === '7d' ? '1h' : '1m';

        fetch(`http://localhost:3000/api/history?range=${range}&window=${win}`)
            .then(res => res.json())
            .then(json => {
                setData(json.map((d: any) => ({
                    ...d,
                    displayTime: new Date(d.time).toLocaleString([], { 
                        hour: '2-digit', 
                        minute: '2-digit', 
                        day: range.includes('d') ? '2-digit' : undefined,
                        month: range.includes('d') ? '2-digit' : undefined
                    })
                })));
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [range, type]);

    return (
        <div className="min-h-screen bg-slate-50 p-8">
            <div className="max-w-6xl mx-auto space-y-6">
                <button onClick={() => navigate('/')} className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-bold">
                    <ArrowLeft size={20} /> Back
                </button>

                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex justify-between items-center mb-8">
                        <h2 className="text-2xl font-black text-slate-800">{config.title} History</h2>
                        <div className="flex bg-slate-100 p-1 rounded-xl">
                            {['15m', '1h', '24h', '7d'].map(r => (
                                <button key={r} onClick={() => setRange(r)} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${range === r ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>
                                    {r.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-[450px] w-full relative">
                        {loading && (
                            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center">
                                <RefreshCw className="animate-spin text-indigo-600" size={32} />
                            </div>
                        )}
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="displayTime" tick={{fontSize: 10}} minTickGap={30} />
                                <YAxis yAxisId="left" tick={{fontSize: 10}} label={{ value: config.unitV || 'Volts', angle: -90, position: 'insideLeft' }} />
                                <YAxis yAxisId="right" orientation="right" tick={{fontSize: 10}} label={{ value: config.unitI || 'Amps', angle: 90, position: 'insideRight' }} />
                                <Tooltip />
                                <Legend onClick={toggleKey} />
                                <Area hide={hiddenKeys[config.v]} yAxisId="left" type="monotone" dataKey={config.v} name={config.vName || "Voltage"} stroke={config.colorV} fill={config.colorV} fillOpacity={0} strokeWidth={3} />
                                <Area hide={hiddenKeys[config.i]} yAxisId="right" type="monotone" dataKey={config.i} name={config.iName || "Current"} stroke={config.colorI} fill="transparent" fillOpacity={0} strokeWidth={3} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsPage;