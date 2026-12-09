"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface SubjectChartPoint {
  subject: string;
  accuracy: number;
  attempted: number;
}

export interface ActivityTrendPoint {
  label: string;
  score: number;
  kind: "Practice" | "Mock Exam";
}

export interface TopicChartPoint {
  topic: string;
  subject: string;
  accuracy: number;
  attempted: number;
}

interface StudentChartsProps {
  subjectData: SubjectChartPoint[];
  trendData: ActivityTrendPoint[];
  topicData?: TopicChartPoint[];
  showTopicBreakdown?: boolean;
}

export function StudentCharts({
  subjectData,
  trendData,
  topicData = [],
  showTopicBreakdown = false,
}: StudentChartsProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Performance Trend Area Chart */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">
              Score Progression Trend
            </CardTitle>
            <CardDescription>
              Recent completed practice sessions &amp; mock examinations (%)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trendData.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  No trend data yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Complete practice sessions or mock exams to plot your real
                  score progression over time.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="orangeScoreFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#ea580c" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#ea580c" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      name="Score (%)"
                      stroke="#ea580c"
                      strokeWidth={2.5}
                      fill="url(#orangeScoreFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Subject Performance Bar Chart */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">
              Subject Accuracy Comparison
            </CardTitle>
            <CardDescription>
              Average accuracy percentage across your GCE subjects
            </CardDescription>
          </CardHeader>
          <CardContent>
            {subjectData.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  No subject scores recorded yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Once you submit answers in your selected subjects, your
                  subject-by-subject comparison chart appears here.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="subject"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="accuracy"
                      name="Accuracy (%)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={44}
                    >
                      {subjectData.map((entry) => (
                        <Cell
                          key={entry.subject}
                          fill={entry.accuracy < 55 ? "#f59e0b" : "#ea580c"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Topic Breakdown Horizontal Bar Chart */}
      {showTopicBreakdown && topicData.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">
              Topic Mastery &amp; Weakness Detection
            </CardTitle>
            <CardDescription>
              Topics below 55% accuracy are highlighted in amber for priority
              revision
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topicData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="topic"
                    width={120}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="accuracy"
                    name="Accuracy (%)"
                    radius={[0, 8, 8, 0]}
                    maxBarSize={24}
                  >
                    {topicData.map((entry) => (
                      <Cell
                        key={`${entry.subject}-${entry.topic}`}
                        fill={entry.accuracy < 55 ? "#f59e0b" : "#16a36a"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
