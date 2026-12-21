import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { memo } from "react";
import type { ExamRecord } from "@/lib/tracker-data";

type ProgressChartProps = {
  records: ExamRecord[];
  targetScore: number;
};

export default memo(function ProgressChart({ records, targetScore }: ProgressChartProps) {
  const chartData = records.map((record, index) => ({
    name: `Test ${index + 1}`,
    apScore: record.apScore,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00E5CC" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#00E5CC" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1E1E28" vertical={false} />
        <XAxis dataKey="name" stroke="#8A8F98" tickLine={false} />
        <YAxis
          domain={[1, 5]}
          ticks={[1, 2, 3, 4, 5]}
          stroke="#8A8F98"
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            background: "#141419",
            border: "1px solid #1E1E28",
            borderRadius: 8,
            color: "#E8ECF0",
          }}
          labelStyle={{ color: "#E8ECF0" }}
        />
        <ReferenceLine
          y={targetScore}
          stroke="#FFB800"
          strokeDasharray="6 4"
          strokeWidth={2}
          label={{
            value: `Target: AP ${targetScore}`,
            position: "insideTopRight",
            fill: "#FFB800",
            fontSize: 12,
          }}
        />
        <Area
          type="monotone"
          dataKey="apScore"
          name="AP estimate"
          stroke="#00E5CC"
          strokeWidth={3}
          fill="url(#scoreFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
});
