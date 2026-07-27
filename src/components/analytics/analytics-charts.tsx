"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsData } from "@/lib/analytics/compute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const AXIS = { fontSize: 12, stroke: "hsl(var(--muted-foreground))" };

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">{children}</div>
      </CardContent>
    </Card>
  );
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
  color: "hsl(var(--popover-foreground))",
};

export function AnalyticsCharts({ data }: { data: AnalyticsData }) {
  const hasDaily = data.daily.length > 0;
  const hasSubjects = data.subjects.length > 0;
  const hasVocab = data.vocabGrowth.length > 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title="Accuracy over time">
        {hasDaily ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={AXIS} />
              <YAxis domain={[0, 100]} tick={AXIS} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="accuracy" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <Empty />
        )}
      </ChartCard>

      <ChartCard title="Subject performance">
        {hasSubjects ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjects}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="subject" tick={AXIS} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis domain={[0, 100]} tick={AXIS} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="accuracy" radius={[6, 6, 0, 0]}>
                {data.subjects.map((s, i) => (
                  <Cell key={i} fill={s.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Empty />
        )}
      </ChartCard>

      <ChartCard title="Vocabulary growth">
        {hasVocab ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.vocabGrowth}>
              <defs>
                <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={AXIS} />
              <YAxis tick={AXIS} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="words" stroke="hsl(var(--primary))" fill="url(#vg)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Empty />
        )}
      </ChartCard>

      <ChartCard title="Study time (minutes/day)">
        {hasDaily ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={AXIS} />
              <YAxis tick={AXIS} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="minutes" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Empty />
        )}
      </ChartCard>
    </div>
  );
}

function Empty() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Not enough data yet — take a quiz to see this chart.
    </div>
  );
}
