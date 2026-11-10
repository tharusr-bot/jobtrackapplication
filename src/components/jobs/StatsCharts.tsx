import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getMonthly, getStatusDistribution, type Application } from "@/lib/jobs";
import { STATUS_STYLES } from "./StatusBadge";

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
};

export function MonthlyChart({ apps, height = 280 }: { apps: Application[]; height?: number }) {
  const data = getMonthly(apps);
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="applications" name="Applications" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="interviews" name="Interviews" fill="var(--status-interview)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="offers" name="Offers" fill="var(--status-offer)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="rejected" name="Rejected" fill="var(--status-rejected)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusPie({ apps, height = 260 }: { apps: Application[]; height?: number }) {
  const data = getStatusDistribution(apps).filter((d) => d.count > 0);
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="count" nameKey="status" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
          {data.map((d) => <Cell key={d.status} fill={STATUS_STYLES[d.status].fill} stroke="var(--card)" />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function StatusBars({ apps }: { apps: Application[] }) {
  const data = getStatusDistribution(apps);
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.status}>
          <div className="mb-1 flex justify-between text-sm"><span>{d.status}</span><span className="font-semibold">{d.count}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${STATUS_STYLES[d.status].dot}`} style={{ width: `${(d.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty() {
  return <p className="py-12 text-center text-sm text-muted-foreground">Add applications to see statistics.</p>;
}
