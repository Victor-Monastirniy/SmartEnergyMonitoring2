import type { ConsumerDevice } from '../types';

export const StatCard = ({ title, value, unit, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2 transition-all hover:shadow-md">
        <div className={`p-2 w-fit rounded-lg ${color}`}><Icon size={24} className="text-white" /></div>
        <div>
            <p className="text-slate-500 text-sm font-medium">{title}</p>
            <h3 className="text-2xl font-bold text-slate-800">
                {value.toFixed(1)}
                <span className="text-xl text-slate-400"> {unit}</span>
            </h3>
        </div>
    </div>
);

export const ConsumerCard = ({ device }: { device: ConsumerDevice }) => {
    const Icon = device.icon;
    const isOnline = device.consumption > 0.1;
    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between transition-all hover:border-indigo-100">
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl bg-slate-50 ${device.color}`}><Icon size={24} /></div>
                <div>
                    <h3 className="font-bold text-slate-800">{device.name}</h3>
                    <span className={`text-xs font-medium uppercase ${isOnline ? 'text-emerald-500' : 'text-slate-400'}`}>{isOnline ? 'Працює' : 'Вимкнений'}</span></div>
            </div>
            <div className="text-right">
                <p className="text-lg font-bold text-slate-800">{device.consumption.toFixed(1)} Вт</p>
                <p className="text-[10px] text-slate-400">{device.voltage.toFixed(1)} В / {device.current.toFixed(2)} A</p>
            </div>
        </div>
    );
};