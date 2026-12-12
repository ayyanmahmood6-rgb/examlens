"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";

function getBarColor(accuracy) {
  if (accuracy === null || accuracy === undefined) return "#4F46E5";
  if (accuracy >= 75) return "#10B981";
  if (accuracy >= 60) return "#F59E0B";
  return "#F43F5E";
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-md text-xs">
      <p className="font-semibold text-[#0F172A] mb-1">{item.topic}</p>
      <div className="space-y-0.5 text-[#475569] tabular-nums">
        <p>
          Frequency: <span className="font-semibold text-[#0F172A]">{item.count} questions</span>
        </p>
        <p>
          Exam Weightage: <span className="font-semibold text-[#0F172A]">{item.weightage}%</span>
        </p>
        {item.totalMarks !== undefined && (
          <p>
            Total Marks: <span className="font-semibold text-[#0F172A]">{item.totalMarks} pts</span>
          </p>
        )}
        {item.accuracy !== null && item.accuracy !== undefined && (
          <p>
            Your Accuracy:{" "}
            <span
              className={`font-semibold ${
                item.accuracy >= 75
                  ? "text-[#10B981]"
                  : item.accuracy >= 60
                    ? "text-[#F59E0B]"
                    : "text-[#F43F5E]"
              }`}
            >
              {item.accuracy}%
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

export default function TopicChart({ data = [] }) {
  if (!data || data.length === 0) {
    return null;
  }

  const chartData = data.slice(0, 10).map((item) => ({
    ...item,
    shortTopic:
      item.topic.length > 24 ? `${item.topic.slice(0, 22)}...` : item.topic,
  }));

  const chartHeight = Math.max(240, chartData.length * 42 + 40);

  return (
    <div className="w-full">
      <div style={{ width: "100%", height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="#E2E8F0"
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: "#64748B", fontSize: 12 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortTopic"
              width={150}
              tick={{ fill: "#0F172A", fontSize: 12, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "#F1F5F9" }} />
            <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
              {chartData.map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={getBarColor(entry.accuracy)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#4F46E5]" />
          Not Quizzed Yet
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
          Strong (&ge;75%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
          Moderate (60–74%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
          Weak (&lt;60%)
        </span>
      </div>
    </div>
  );
}
