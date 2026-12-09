"use client";

import React, { useState, useEffect, useRef } from "react";
import GridLayout from "react-grid-layout";
import { tempCoutriesWithSites } from "@/data/temp-coutries-sites";
import { SECTIONS } from "@/data/sections";
import { getDeltaColorClass } from "@/data/variable-polarity";

import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export function CustomDashboard() {
  const [layout, setLayout] = useState<any[]>([]);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState<number>(1200);

  useEffect(() => {
  const el = gridContainerRef.current;
  if (!el) return;

  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      setGridWidth(entry.contentRect.width);
    }
  });

  observer.observe(el);
  return () => observer.disconnect();
  }, []);

  const [country, setCountry] = useState<string>("");
  const [site, setSite] = useState<string>("");
  const [siteOptions, setSiteOptions] = useState<any[]>([]);

  const [chartToAdd, setChartToAdd] = useState<string>("");

  //const [dashboardFilters, setDashboardFilters] = useState({});
  const getCurrentFilters = () => {
  const newFilters: any = {};
  if (country) newFilters.country = country;
  if (country && site) newFilters.site = site;
  return newFilters;
  };

  const countryOptionsList = Object.keys(tempCoutriesWithSites).map(tCWS => ({ value: tCWS, label: tCWS }));
  const siteOptionsList = (Object.keys(tempCoutriesWithSites) as (keyof typeof tempCoutriesWithSites)[]).reduce((acc, current) => {
      acc[current] = tempCoutriesWithSites[current].map(tCWS => ({ value: tCWS, label: tCWS }));
      return acc;
  }, {} as Record<string, any[]>);

  const handleCountryChange = (newCountry: string) => {
      setCountry(newCountry);
      setSite(""); // Reset site when country changes
      setSiteOptions(siteOptionsList[newCountry] || []);
  };

  const handleSiteChange = (newSite: string) => {
      setSite(newSite);
  };

  /*const handleApplyFilters = () => {
    let newFilters: any = {};
    if (country) newFilters.country = country;
    if (country && site) newFilters.site = site;
    
    setDashboardFilters(newFilters);
  };*/

  const handleLayoutChange = (newLayout: any) => {
    // Merge the new X/Y/W/H coordinates from the library 
    // with the custom data (categoryName, chartSettings) we already have in state!
    const mergedLayout = newLayout.map((newBox: any) => {
      const existingBox = layout.find((l) => l.i === newBox.i);
      return { ...existingBox, ...newBox };
    });
    
    setLayout(mergedLayout);
  };

  // Flatten the SECTIONS data into a list of options for the dropdown
  const availableCharts = SECTIONS.flatMap(section => 
    section.charts
      .filter(chart => chart.variableName && chart.variableName.trim() !== "")
      .map(chart => ({
        value: chart.variableName, // We use variableName as the unique ID
        label: chart.label,
        categoryName: section.categoryName,
        chartSettings: chart
      }))
  );

  const getNextX = (currentLayout: any[]) => {
    let leftBottom = 0;
    let rightBottom = 0;

    currentLayout.forEach(item => {
      const bottom = (item.y ?? 0) + (item.h ?? 4);
      if (item.x < 2) leftBottom = Math.max(leftBottom, bottom);
      if (item.x + item.w > 2) rightBottom = Math.max(rightBottom, bottom);
    });

    // Left side if it's shorter or tied (like right below a full-width box)
    return leftBottom <= rightBottom ? 0 : 2;
  };

  const handleAddBox = () => {
    if (!chartToAdd || !country) return;

    const selectedChartData = availableCharts.find(c => c.value === chartToAdd)
    if (!selectedChartData) return;

    const newId = `new-box-${Date.now()}`; // Creates a unique ID
    
    const newBox = {
      i: newId, 
      x: getNextX(layout), 
      y: Infinity, 
      w: 2, h: 6,
      categoryName: selectedChartData.categoryName,
      chartSettings: selectedChartData.chartSettings,
      filters: getCurrentFilters()
    };

    setLayout([...layout, newBox]);
  };

  const handleCompare = (baseline: [string, string], anomaly: [string, string], boxFilters: any, sourceChart?: any) => {
    const newId = `comparison-${Date.now()}`;
    
    const newBox = {
      i: newId, 
      x: getNextX(layout), 
      y: Infinity, 
      w: 2, h: 6,
      isComparison: true, // A flag so we know this isn't a standard chart
      baseline: baseline,
      anomaly: anomaly,
      filters: boxFilters || {},
      sourceVariable: sourceChart?.variableName,
      sourceLabel: sourceChart?.label
    };

    setLayout([...layout, newBox]);
  };

  const handleAddChartByLabel = (variableName: string, boxFilters: any, baseline?: [string, string], anomaly?: [string, string]) => {
  // Finds the matching chart and its parent section in SECTIONS
  let foundCategory = "";
  let foundChartSettings = null;

  for (const section of SECTIONS) {
    const match = section.charts.find(c => c.variableName === variableName);
    if (match) {
      foundCategory = section.categoryName;
      foundChartSettings = match;
      break;
    }
  }

  if (!foundChartSettings) return;

  // Create a new grid box for this chart
  const newChartBox = {
    i: `chart-${foundChartSettings.variableName}-${Date.now()}`,
    x: getNextX(layout),
    y: Infinity,
    w: 2,
    h: 6,
    categoryName: foundCategory,
    chartSettings: foundChartSettings,
    filters: boxFilters || {},
    initialBaseline: baseline ?? null,
    initialAnomaly: anomaly ?? null,
  };

  setLayout(prev => [...prev, newChartBox]);
  };

  // Filters out the box you clicked and updates the layout
  const handleRemoveBox = (idToRemove: string) => {
    const updatedLayout = layout.filter((item) => item.i !== idToRemove);
    setLayout(updatedLayout);
  };

  return (
    <div className="w-full max-w-[1600px] min-h-screen bg-gray-50 p-4">
      <div className="sticky top-20 z-40 mx-auto mb-4 flex items-center justify-between w-full max-w-[1200px] bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center gap-4 flex-1">
          <div>
            <h3>Country</h3>
            <div className="relative">
              <select
                className="w-full border border-gray-300 rounded pl-2 pr-10 py-1 text-base bg-white"
                value={country || ""}
                onChange={(e) => handleCountryChange(e.target.value)}
              >
                <option value="">Select country</option>
                {countryOptionsList.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {country && (
                <button
                  type="button"
                  onClick={() => handleCountryChange("")}
                  className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 text-xs font-bold px-1"
                  title="Clear selection"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div>
            <h3>Hospital</h3>
            <div className="relative">
              <select
                className="w-full border border-gray-300 rounded pl-2 pr-10 py-1 text-base bg-white"
                value={site || ""}
                onChange={(e) => handleSiteChange(e.target.value)}
              >
                <option value="">All hospitals</option>
                {siteOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {site && (
                <button
                  type="button"
                  onClick={() => handleSiteChange("")}
                  className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 text-xs font-bold px-1"
                  title="Clear selection"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-end gap-2 border-l pl-4 ml-4 border-gray-300">
          <div>
          <h3>Variables</h3>
          <select 
            className="border border-gray-300 rounded px-2 py-1 text-base"
            value={chartToAdd}
            onChange={(e) => setChartToAdd(e.target.value)}
          >
            <option value="">Select a chart to add...</option>
            {availableCharts.map((chart) => (
              <option key={chart.value} value={chart.value}>
                {chart.label}
              </option>
            ))}
          </select>
          </div>
          <button
            onClick={handleAddBox}
            disabled={!chartToAdd || !country}
            className={`rounded px-4 py-2 font-bold text-white transition-colors ${
              chartToAdd && country ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400 cursor-not-allowed"
            }`}
          >
            + Add Box
          </button>
        </div>
      </div>
      
      <div ref={gridContainerRef} className="w-full">
        <GridLayout
          className="layout"
          layout={layout}
          width={gridWidth}
          onLayoutChange={handleLayoutChange}
          gridConfig={{
            cols: 4,
            rowHeight: 50,
            containerPadding: [0, 0]
          }}
          dragConfig={{
            handle: ".drag-handle"
          }}
        >
          {layout.map((item) => {
            const locationLabel = [item.filters?.country, item.filters?.site]
              .filter(Boolean)
              .join(" / ");
            return(
            <div key={item.i} className="flex flex-col h-full overflow-visible hover:z-30 rounded border bg-white shadow-sm">
              <div className="drag-handle flex items-center justify-between cursor-move bg-blue-200 p-2 text-base rounded-t">
                {item.isComparison ? (
                    <div className="flex items-start gap-2 pr-2 leading-snug">
                      <span>Compare:</span>
                      <div className="flex flex-col text-base">
                        <span className="font-semibold text-[#3b82f6]">{item.baseline[0]}–{item.baseline[1]}</span>
                        <span className="font-semibold text-[#ec7615]">{item.anomaly[0]}–{item.anomaly[1]}</span>
                      </div>
                      {locationLabel && (
                        <span className="rounded bg-blue-300/70 px-1.5 py-0.5 text-xs font-normal text-blue-900">
                          {locationLabel}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="truncate pr-2">
                      {item.chartSettings?.label || `Box ID: ${item.i}`}
                      {locationLabel && (
                        <span className="ml-2 rounded bg-blue-300/70 px-1.5 py-0.5 text-xs font-normal text-blue-900">
                          {locationLabel}
                        </span>
                      )}
                    </span>
                  )
                }

                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => handleRemoveBox(item.i)}
                  className="rounded bg-red-500 px-2 py-1 text-xs text-white hover:bg-red-600 transition-colors shrink-0"
                >
                  X
                </button>
              </div>

              <div className={`flex-1 p-4 ${item.isComparison ? "overflow-hidden" : "overflow-visible"}`} onMouseDown={(e) => e.stopPropagation()}>
                {item.isComparison ? (
                  <ComparisonTable 
                    baseline={item.baseline} 
                    anomaly={item.anomaly} 
                    filters={item.filters || {}}
                    sourceVariable={item.sourceVariable}
                    sourceLabel={item.sourceLabel}
                    onVariableClick={(variableName) => handleAddChartByLabel(variableName, item.filters, item.baseline, item.anomaly)}
                  />
                ) :
                item.chartSettings ? (
                  <BrushingChart 
                    categoryName={item.categoryName} 
                    chartSettings={item.chartSettings}
                    filters={item.filters || {}}
                    initialBaseline={item.initialBaseline}
                    initialAnomaly={item.initialAnomaly}
                    onCompare={(baseline, anomaly) => handleCompare(baseline, anomaly, item.filters, item.chartSettings)}
                  />
                ) : (
                  <p>Content for {item.i} goes here...</p>
                )}
              </div>
            </div>
            );
          })}
        </GridLayout>
      </div>
    </div>
  );
}

// Define the props so the dashboard can tell it what to fetch
interface BrushingChartProps {
  categoryName: string;
  chartSettings: any;
  filters: any;
  onCompare?: (baseline: [string, string], anomaly: [string, string]) => void;
  initialBaseline?: [string, string] | null;
  initialAnomaly?: [string, string] | null;
}

export function BrushingChart({ categoryName, chartSettings, filters, onCompare, initialBaseline = null, initialAnomaly = null, }: BrushingChartProps){
  const [refAreaLeft, setRefAreaLeft] = useState<string | null>(null);
  const [refAreaRight, setRefAreaRight] = useState<string | null>(null);

  const [baseline, setBaseline] = useState<[string, string] | null>(initialBaseline);
  const [anomaly, setAnomaly] = useState<[string, string] | null>(initialAnomaly);

  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const COLORS = ["#8884d8", "#ff7300", "#10b981", "#f02e2e", "#f59e0b", "#3b82f6", "#ec4899"];
  const [seriesKeys, setSeriesKeys] = useState<string[]>([]);

  const [showCountry, setShowCountry] = useState(false);

  const [splitBy, setSplitBy] = useState<string>("");

  const splitOptions = Array.from(
    new Map(
      SECTIONS.flatMap((s) => s.charts)
        .filter(
          (c) =>
            c.variableName &&
            c.variableName !== chartSettings?.variableName &&
            ["categorical", "categorical_binary"].includes(c.variableType)
        )
        .map((c) => [c.variableName.toLowerCase(), c])
    ).values()
  );

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ? process.env.NEXT_PUBLIC_BASE_PATH.toLowerCase() : "";
      
      try {
        const response = await fetch(
          `${basePath}/api/data/${categoryName.toLowerCase()}/${chartSettings.variableName.toLowerCase()}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              aggregationType: chartSettings.aggregationType, 
              variableType: chartSettings.variableType, 
              filters: filters,
              splitBy: splitBy || undefined
            }),
          }
        );

        if (response.ok) {
        const jsonResponse = await response.json();

        const hospitalDatasets = filters?.site && !showCountry
          ? jsonResponse.datasets.filter((dt: any) => dt.label?.includes("Hospital"))
          : [];

        const targetDatasets = hospitalDatasets.length > 0 ? hospitalDatasets : jsonResponse.datasets;

        // Clean up labels: "Country: Celestria - ischemic" -> "ischemic"
        const cleanLabel = (rawLabel: string | undefined, idx: number) => {
          if (!rawLabel) return `Series ${idx + 1}`;
          const parts = rawLabel.split(" - ");
          return parts.length > 1 ? parts[parts.length - 1] : rawLabel;
        };

        const keys = targetDatasets.map((dt: any, idx: number) => showCountry ? (dt.label || `Series ${idx + 1}`) : cleanLabel(dt.label, idx));
        setSeriesKeys(keys);

        const allRows = jsonResponse.labels.map((label: string, index: number) => {
          const row: Record<string, any> = { YQ: label };
          let hasData = false;

          targetDatasets.forEach((dt: any, idx: number) => {
            const key = keys[idx];
            const rawValue = dt.data[index];
            if (rawValue !== null && rawValue !== undefined && !isNaN(rawValue)) {
              row[key] = rawValue;
              hasData = true;
            } else {
              row[key] = null;
            }
          });

          return { row, hasData };
        });

        const firstIndex = allRows.findIndex((item: any) => item.hasData);
        let lastIndex = -1;
        for (let i = allRows.length - 1; i >= 0; i--) {
          if (allRows[i].hasData) {
            lastIndex = i;
            break;
          }
        }

        const rechartsFormattedData =
          firstIndex === -1
            ? []
            : allRows.slice(firstIndex, lastIndex + 1).map((item: any) => item.row);

        setChartData(rechartsFormattedData)
      }

      } catch (error) {
        console.error("Error fetching chart data", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (chartSettings?.variableName) {
      fetchData();
    }
  }, [categoryName, chartSettings, filters, showCountry, splitBy]);

  interface ChartEvent {
    activeLabel?: string;
  }

  // Capture the starting point of the drag
  const handleMouseDown = (e: ChartEvent) => {
    if (e?.activeLabel) setRefAreaLeft(e.activeLabel);
  };

  // Capture the current point while dragging
  const handleMouseMove = (e: ChartEvent) => {
    if (refAreaLeft && e?.activeLabel) {
      setRefAreaRight(e.activeLabel);
    }
  };

  // The selection when the mouse is released
  const handleMouseUp = () => {
    if (refAreaLeft && refAreaRight) {
      const leftIdx = chartData.findIndex((d) => d.YQ === refAreaLeft);
      const rightIdx = chartData.findIndex((d) => d.YQ === refAreaRight);

      // Ensure [start, end] is always in chronological order
      const [start, end]: [string, string] =
        leftIdx <= rightIdx
          ? [refAreaLeft, refAreaRight]
          : [refAreaRight, refAreaLeft];

      console.log(`User brushed from ${start} to ${end}`)

      if(!baseline){
        setBaseline([start, end]);
      }else if (!anomaly){
        const newAnomaly: [string, string] = [start, end];
        setAnomaly(newAnomaly);

        if(onCompare){
          onCompare(baseline, newAnomaly)
        }
      }
    }

    // Uncomment the lines below to clear the box after releasing the mouse
      setRefAreaLeft(null);
      setRefAreaRight(null);
  };

  // A quick way for the user to start over if they messed up
  const handleResetBrush = () => {
    setBaseline(null);
    setAnomaly(null);
  };
  
  const renderLegend = ({ payload }: any) => {
  if (!payload) return null;

    return (
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-xs">
        {payload.map((entry: any) => {
          const isFaded = Boolean(filters?.site) && entry.value.includes("Country");
          const parts = entry.value.split(" - ");
          const shortName = parts.length > 1 ? parts[parts.length - 1] : entry.value;
          const displayLabel =
            isFaded && parts.length > 1 ? `${shortName} (Country)` : shortName;

          return (
            <div
              key={entry.value}
              className="flex items-center gap-1.5"
              style={{ opacity: isFaded ? 0.55 : 1 }}
            >
              <span
                className={`inline-block w-4 border-t-2 ${isFaded ? "border-dashed" : ""}`}
                style={{ borderColor: entry.color }}
              />
              <span style={{ color: entry.color }} className="font-medium">
                {displayLabel}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded border border-gray-300 bg-white px-3 py-2 text-sm shadow-md">
      <p className="mb-1 font-semibold text-gray-800">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} style={{ color: entry.color }} className="text-xs">
          {entry.name}:{" "}
          {typeof entry.value === "number"
            ? Number(entry.value.toFixed(3))
            : entry.value}
        </p>
      ))}
      <p className="mt-1.5 border-t border-gray-200 pt-1 text-[11px] italic text-gray-500">
        Click and drag to brush KPI
      </p>
    </div>
  );
};

  const availableDates = chartData.map((d) => d.YQ);

  const clampRange = (range: [string, string] | null): [string, string] | null => {
    if (!range || availableDates.length === 0) return null;
    const [start, end] = range;
    const inRange = availableDates.filter((d) => d >= start && d <= end);
    if (inRange.length === 0) return null;
    return [inRange[0], inRange[inRange.length - 1]];
  };

  const displayBaseline = clampRange(baseline);
  const displayAnomaly = clampRange(anomaly);

  return (
    // userSelect: 'none' prevents accidental text highlighting while dragging
    <div className="flex flex-col" style={{ userSelect: 'none', width: '100%', height: '100%' }}> 
      <div className="flex justify-between items-center mb-2 px-2 gap-2">
        <select
        value={splitBy}
        onChange={(e) => setSplitBy(e.target.value)}
        className="border border-gray-300 rounded px-2 py-1 text-base text-gray-700 bg-white max-w-[160px]">
        <option value="">Split by...</option>
        {splitOptions.map((opt) => (
          <option key={opt.variableName} value={opt.variableName}>
            {opt.label}
          </option>
        ))}
        </select>

        {/* Step-by-step instructions badge */}
        {baseline && !anomaly && (
          <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded animate-pulse">
            Baseline set! Brush a second range to compare.
          </span>
        )}
        {(baseline || anomaly) && (
          <button onClick={handleResetBrush} className="text-xs text-red-500 hover:underline font-semibold">
            Reset Brush
          </button>
        )}
      </div>

      <div className="flex-1 w-full min-h-0 relative">
        {isLoading ? (
           <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
             <span className="font-semibold text-gray-500">Loading data...</span>
           </div>
           ) : chartData.length === 0 ? (
           <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
             <span className="font-semibold text-orange-500">Please select a hospital to view data.</span>
           </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%"> 
            <LineChart
              data={chartData}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="YQ" />
              <YAxis />
              <Tooltip
                content={renderTooltip}
                allowEscapeViewBox={{ x: false, y: true }}
                wrapperStyle={{ zIndex: 50 }}
              />
              <Legend content={renderLegend} />
              {seriesKeys.map((key, index) => {
                const isCountryKey = key.includes("Country");
                const isFaded = Boolean(filters?.site) && isCountryKey;

                const sameGroupKeys = seriesKeys.filter((k) => k.includes("Country") === isCountryKey);
                const colorIndex = sameGroupKeys.indexOf(key);
                const color = COLORS[colorIndex % COLORS.length];
                
                return(
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={color}
                    strokeOpacity={isFaded ? 0.8 : 1}
                    strokeDasharray={isFaded ? "5 5" : undefined}
                    strokeWidth={isFaded ? 1.5 : 2}
                    dot={isFaded ? { r: 2, fillOpacity: 0.75, strokeOpacity: 0.75 } : { r: 3 }}
                    connectNulls={false}
                  />
                );
              })}
              
              {/* Active Drag Box (Gray) */}
              {refAreaLeft && refAreaRight && (
                <ReferenceArea x1={refAreaLeft} x2={refAreaRight} strokeOpacity={0.3} fill="#9ca3af" fillOpacity={0.3} />
              )}
               
              {/* The Locked Baseline Box (Blue) */}
              {displayBaseline && (
                <ReferenceArea x1={displayBaseline[0]} x2={displayBaseline[1]} strokeOpacity={0.8} fill="#3b82f6" fillOpacity={0.2} />
              )}

              {/* The Locked Anomaly Box (Red) */}
              {displayAnomaly && (
                <ReferenceArea x1={displayAnomaly[0]} x2={displayAnomaly[1]} strokeOpacity={0.8} fill="#ec7615" fillOpacity={0.2} />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="flex items-center gap-16">
        {filters?.site && (
          <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showCountry}
              onChange={(e) => setShowCountry(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 cursor-pointer"
            />
            Show Country
          </label>
          )}
      </div>
    </div>
  );
}

interface ComparisonTableProps {
  baseline: [string, string];
  anomaly: [string, string];
  filters: any;
  sourceVariable?: string;
  sourceLabel?: string;
  onVariableClick?: (variableName: string) => void;
}

export function ComparisonTable({ baseline, anomaly, filters, sourceVariable, sourceLabel, onVariableClick }: ComparisonTableProps) {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchComparisonData = async () => {
      setIsLoading(true);
        try {
        // Grab all supported variables from SECTIONS (skipping empty variableNames)
        const allTestableCharts = SECTIONS
          .filter(section => section.categoryName !== "angel_awards") // Angel Awards are computed thresholds, not raw CSV columns
          .flatMap(section => section.charts)
          .filter(chart => 
            chart.variableName && 
            chart.variableName.trim() !== "" &&
            ["quantitative", "categorical", "categorical_binary"].includes(chart.variableType)
          );

        // Deduplicate by variableName so each column is only tested once
        const uniqueVariables = Array.from(
          new Map(allTestableCharts.map(item => [item.variableName.toLowerCase(), item])).values()
        ).map(chart => ({
          label: chart.label,
          variableName: chart.variableName,
          variableType: chart.variableType,
          aggregationType: chart.aggregationType
        }));

        // Send them along with the dates and filters
        const payload = {
          baseline: baseline,
          anomaly: anomaly,
          filters: filters,
          variablesToTest: uniqueVariables
        };

        const basePath = process.env.NEXT_PUBLIC_BASE_PATH 
            ? process.env.NEXT_PUBLIC_BASE_PATH.toLowerCase() 
            : "";

        const response = await fetch(`${basePath}/api/data/compare`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const resultData = await response.json();
        setData(resultData);

      } catch (error) {
        console.error("Failed to fetch comparison data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchComparisonData();
  }, [baseline, anomaly, filters]);

  const sourceRow = data.find(
  (row) =>
    (sourceVariable && row.variableName?.toLowerCase() === sourceVariable.toLowerCase()) ||
    (sourceLabel && row.variable === sourceLabel)
  );

  // Preserve the exact order from SECTIONS (matching the Variables dropdown)
  const orderedVars = Array.from(
    new Set(
      SECTIONS
        .filter((s) => s.categoryName !== "angel_awards")
        .flatMap((s) => s.charts)
        .filter((c) => c.variableName && c.variableName.trim() !== "")
        .map((c) => c.variableName.toLowerCase())
    )
  );

  const orderMap = new Map(orderedVars.map((name, idx) => [name, idx]));
  const sourceIdx = sourceVariable ? orderMap.get(sourceVariable.toLowerCase()) : undefined;

  // Exclude the brushed variable from the main list since it's already pinned at the top
  const otherRows = data.filter(
    (row) => !sourceVariable || row.variableName?.toLowerCase() !== sourceVariable.toLowerCase()
  );

  const beforeRows =
    sourceIdx !== undefined
      ? otherRows.filter((row) => (orderMap.get(row.variableName?.toLowerCase()) ?? Infinity) < sourceIdx)
      : otherRows;

  const afterRows =
    sourceIdx !== undefined
      ? otherRows.filter((row) => (orderMap.get(row.variableName?.toLowerCase()) ?? -1) > sourceIdx)
      : [];

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-gray-500 font-semibold">Running statistical analysis...</span>
      </div>
    );
  }

  const renderRow = (row: any, i: number) => (
    <tr
      key={`${row.variableName}-${i}`}
      onClick={() => onVariableClick?.(row.variableName)}
      className="border-b hover:bg-blue-50 cursor-pointer transition-colors"
      title="Click to open chart"
    >
      <td className="p-2 font-medium text-blue-700 hover:underline">
        {row.variable}
      </td>
      <td className="px-3 py-2 text-xs font-medium whitespace-nowrap">
        <span className={getDeltaColorClass(row.variableName, row.direction, row.delta)}>
          {row.delta || "—"}
        </span>
      </td>
      <td
        title={row.testType ? `${row.testType} (n = ${row.baseN} vs ${row.anomN})` : undefined}
        className={`p-2 font-bold ${row.pValue < 0.05 ? "text-green-600" : "text-gray-500"}`}
      >
        {row.pValue.toFixed(3)}
      </td>
    </tr>
  );

  return (
    <div className="flex flex-col h-full w-full">
      {sourceLabel && (
      <div className="mb-3 flex items-center justify-between gap-2 rounded border border-blue-200 bg-blue-50/70 px-3 py-2 text-sm">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
            Brushed Variable
          </div>
          <div className="font-semibold text-gray-900 truncate">{sourceLabel}</div>
        </div>

        {sourceRow ? (
          <div className="flex items-center gap-3 shrink-0">
            <h3>Delta</h3>
            <span className={`text-xs font-medium ${getDeltaColorClass(sourceRow.variableName, sourceRow.direction, sourceRow.delta)}`}>
              {sourceRow.delta || "—"}
            </span>
            <span
              title={sourceRow.testType ? `${sourceRow.testType} (n = ${sourceRow.baseN} vs ${sourceRow.anomN})` : undefined}
              className={`font-bold text-xs px-2 py-0.5 rounded ${
                sourceRow.pValue < 0.05
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              p = {sourceRow.pValue.toFixed(3)}
            </span>
          </div>
        ) : (
          <span className="text-xs text-gray-500 shrink-0">Not significant / no data</span>
        )}
      </div>
      )}

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="p-2 border-b">Variable</th>
              <th className="p-2 border-b">Change (Delta)</th>
              <th className="p-2 border-b whitespace-nowrap">P-Value</th>
            </tr>
          </thead>
          <tbody>
            {sourceIdx !== undefined ? (
              <>
                {beforeRows.length > 0 && (
                  <>
                    <tr className="bg-amber-50 border-y border-amber-200">
                      <td colSpan={3} className="px-2 py-1 text-xs font-bold uppercase tracking-wide text-amber-800">
                        ↑ Upstream / Prior Factors ({beforeRows.length})
                      </td>
                    </tr>
                    {beforeRows.map(renderRow)}
                  </>
                )}

                {afterRows.length > 0 && (
                  <>
                    <tr className="bg-purple-50 border-y border-purple-200">
                      <td colSpan={3} className="px-2 py-1 text-xs font-bold uppercase tracking-wide text-purple-800">
                        ↓ Downstream / Subsequent Variables ({afterRows.length})
                      </td>
                    </tr>
                    {afterRows.map(renderRow)}
                  </>
                )}
              </>
            ) : (
              data.map(renderRow)
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}