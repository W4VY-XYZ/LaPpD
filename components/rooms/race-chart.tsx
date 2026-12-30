"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import {
  formatMinorCurrency,
  getCurrencyInfo,
  type CurrencyCode,
} from "@/lib/currency";
import {
  PLAYER_COLORS,
  type DashboardMember,
} from "@/components/rooms/arena-scoreboard";

interface ChartPoint {
  date: string;
  timestamp: number;
  totals: Record<string, number>;
}

interface RaceChartProps {
  members: DashboardMember[];
  chartSeries: ChartPoint[];
  baseCurrency: CurrencyCode;
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

function formatCompactAxis(valueMinor: number, currency: CurrencyCode): string {
  const major = valueMinor / 100;
  const symbol = getCurrencyInfo(currency).symbol;
  if (major >= 1_000_000) {
    return `${symbol}${(major / 1_000_000).toFixed(1)}M`;
  }
  if (major >= 1_000) {
    return `${symbol}${(major / 1_000).toFixed(0)}k`;
  }
  return `${symbol}${major.toFixed(0)}`;
}

export function RaceChart({
  members,
  chartSeries,
  baseCurrency,
}: RaceChartProps) {
  const chartData = chartSeries.map((point) => {
    const row: Record<string, string | number> = {
      date: formatShortDate(point.date),
      rawDate: point.date,
    };
    for (const member of members) {
      row[member.userId] = point.totals[member.userId] ?? 0;
    }
    return row;
  });

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-medium text-foreground">
            Cumulative Race
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Verified side-hustle earnings trajectory across the season.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {members.map((member, index) => (
            <div
              key={member.userId}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: PLAYER_COLORS[index % PLAYER_COLORS.length],
                }}
              />
              <span className="max-w-[110px] truncate">{member.name}</span>
            </div>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-16 text-center px-4">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Race telemetry starts on first verified receipt
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Once a peer verifies an earnings entry, each player&apos;s cumulative
            line will plot here in real time.
          </p>
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                stroke="var(--muted-foreground)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={64}
                tickFormatter={(val: number) =>
                  formatCompactAxis(val, baseCurrency)
                }
              />
              <Tooltip
                cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-border bg-background/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-sm">
                      <p className="mb-2 font-mono text-[11px] text-muted-foreground">
                        {label}
                      </p>
                      <div className="space-y-1.5">
                        {payload.map((item) => {
                          const member = members.find(
                            (m) => m.userId === item.dataKey
                          );
                          return (
                            <div
                              key={String(item.dataKey)}
                              className="flex items-center justify-between gap-5 text-xs"
                            >
                              <span className="inline-flex items-center gap-1.5 text-foreground">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                                {member?.name ?? item.name}
                              </span>
                              <span className="font-mono tabular-nums font-medium text-foreground">
                                {formatMinorCurrency(
                                  Number(item.value ?? 0),
                                  baseCurrency
                                )}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }}
              />
              {members.map((member, index) => (
                <Line
                  key={member.userId}
                  type="monotone"
                  dataKey={member.userId}
                  name={member.name}
                  stroke={PLAYER_COLORS[index % PLAYER_COLORS.length]}
                  strokeWidth={2.25}
                  dot={{ r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
