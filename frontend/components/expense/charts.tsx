"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryTotal, MonthPoint } from "@/lib/api/types";

export const CHART_COLORS = [
  "#004352",
  "#0f5c6e",
  "#5c3305",
  "#78491b",
  "#00435288",
  "#5c330588",
];

type Format = (value: number) => string;

function TooltipContent({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  format: Format;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface-container-lowest px-3 py-2 shadow-lg">
      <p className="type-label-md mb-1">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="type-body-sm flex items-center justify-between gap-4">
          <span>{entry.name}</span>
          <strong>{format(Number(entry.value ?? 0))}</strong>
        </p>
      ))}
    </div>
  );
}

export function CashflowChart({ series, format }: { series: MonthPoint[]; format: Format }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value: number) => format(value)}
            fontSize={10}
          />
          <Tooltip content={<TooltipContent format={format} />} />
          <Bar dataKey="income" name="Income" fill="#059669" maxBarSize={16} radius={[4, 4, 0, 0]} />
          <Bar dataKey="expense" name="Expenses" fill="#4F46E5" maxBarSize={16} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({
  data,
  format,
  title = "Spending mix",
}: {
  data: CategoryTotal[];
  format: Format;
  title?: string;
}) {
  const total = data.reduce((sum, entry) => sum + entry.total, 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="category"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<TooltipContent format={format} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <p className="type-title-md text-center">
        {format(total)} <span className="type-body-sm text-muted-foreground">{title}</span>
      </p>
      <ul className="flex flex-col gap-1">
        {data.slice(0, 6).map((entry, index) => (
          <li key={entry.category} className="flex items-center justify-between gap-2">
            <span className="type-body-sm flex items-center gap-2 capitalize">
              <span
                className="size-2 rounded-full"
                style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
              />
              {entry.category}
            </span>
            <span className="type-body-sm">{format(entry.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnnualBars({
  series,
  focusMonth,
  format,
}: {
  series: MonthPoint[];
  focusMonth?: number;
  format: Format;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis width={56} tickFormatter={(value: number) => format(value)} fontSize={10} />
          <Tooltip content={<TooltipContent format={format} />} />
          <Bar dataKey="expense" name="Expenses" maxBarSize={30} radius={[4, 4, 0, 0]}>
            {series.map((point) => (
              <Cell
                key={point.month}
                fill={focusMonth === point.month ? "#5c3305" : "#004352"}
                fillOpacity={focusMonth === point.month ? 1 : 0.45}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthBars({ series, format }: { series: MonthPoint[]; format: Format }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis width={56} tickFormatter={(value: number) => format(value)} fontSize={10} />
          <Tooltip content={<TooltipContent format={format} />} />
          <Bar dataKey="income" name="Income" fill="#059669" fillOpacity={0.6} maxBarSize={18} />
          <Bar dataKey="expense" name="Expenses" fill="#4F46E5" maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyOutflow({
  days,
  format,
}: {
  days: Array<{ day: number; label: string; total: number }>;
  format: Format;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="outflow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#059669" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" interval={4} tickLine={false} axisLine={false} fontSize={10} />
          <YAxis width={56} tickFormatter={(value: number) => format(value)} fontSize={10} />
          <Tooltip content={<TooltipContent format={format} />} />
          {[0, 7, 14, 21, 28].map((start) => (
            <ReferenceArea
              key={start}
              x1={String(start + 1)}
              x2={String(Math.min(start + 7, days.length))}
              fill="#004352"
              fillOpacity={0.04}
            />
          ))}
          <Area
            type="monotone"
            dataKey="total"
            name="Spent"
            stroke="#059669"
            strokeWidth={2}
            fill="url(#outflow)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
