"use client";

import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  BriefcaseIcon, TrendingUp, Brain
} from "lucide-react";
import { format } from "date-fns";
import {
  Card, CardContent, CardHeader, CardTitle
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// ✅ 🔥 MAIN FIX FUNCTION
const parseToArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return value.split(",").map(v => v.trim());
  return [];
};

const DashboardView = ({ insights }) => {
  const active = insights;

  const salaryData = (active.salaryRanges || []).map((range) => ({
    name: range.role,
    min: range.min / 1000,
    max: range.max / 1000,
    median: range.median / 1000,
  }));

  return (
    <div className="space-y-6">

      {/* TOP CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <Card>
          <CardHeader>
            <CardTitle>Market Outlook</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{active.marketOutlook}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{active.growthRate}%</div>
            <Progress value={active.growthRate} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Demand</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{active.demandLevel}</div>
          </CardContent>
        </Card>

      </div>

      {/* SKILLS */}
      <Card>
        <CardHeader>
          <CardTitle>Top Skills</CardTitle>
        </CardHeader>
        <CardContent>
          {parseToArray(active.topSkills).map(skill => (
            <Badge key={skill}>{skill}</Badge>
          ))}
        </CardContent>
      </Card>

      {/* TRENDS */}
      <Card>
        <CardHeader>
          <CardTitle>Key Trends</CardTitle>
        </CardHeader>
        <CardContent>
          {parseToArray(active.keyTrends).map((trend, i) => (
            <div key={i}>{trend}</div>
          ))}
        </CardContent>
      </Card>

      {/* RECOMMENDED */}
      <Card>
        <CardHeader>
          <CardTitle>Recommended Skills</CardTitle>
        </CardHeader>
        <CardContent>
          {parseToArray(active.recommendedSkills).map(skill => (
            <Badge key={skill}>{skill}</Badge>
          ))}
        </CardContent>
      </Card>

      {/* CHART */}
      <Card>
        <CardHeader>
          <CardTitle>Salary Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salaryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="min" />
              <Bar dataKey="median" />
              <Bar dataKey="max" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

    </div>
  );
};

export default DashboardView;