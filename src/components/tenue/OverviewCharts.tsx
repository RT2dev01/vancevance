import { memo, useEffect, useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatCents } from "@/lib/finance/money"
import type { Analysis } from "@/lib/finance/types"

const IN_COLOR = "#145232"
const OUT_COLOR = "#7a2f26"

const PIE_COLORS = [
  "#145232",
  "#1e6b45",
  "#2a8558",
  "#3a9f6b",
  "#4ab97e",
  "#7a2f26",
  "#9a3f36",
  "#ba4f46",
  "#da5f56",
  "#ea6f66",
]

type Props = {
  analysis: Analysis
}

const formatTooltip = (value: number) => formatCents(value)

function OverviewChartsInner({ analysis }: Props) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const comparisonData = useMemo(
    () => [
      { name: "Entrées", value: analysis.inCents, fill: IN_COLOR },
      { name: "Sorties", value: analysis.outCents, fill: OUT_COLOR },
    ],
    [analysis.inCents, analysis.outCents],
  )

  const outPostes = useMemo(
    () =>
      analysis.postes
        .filter((p) => p.kind === "out" && p.cents > 0)
        .sort((a, b) => b.cents - a.cents)
        .slice(0, 6),
    [analysis.postes],
  )

  const inPostes = useMemo(
    () =>
      analysis.postes
        .filter((p) => p.kind === "in" && p.cents > 0)
        .sort((a, b) => b.cents - a.cents)
        .slice(0, 6),
    [analysis.postes],
  )

  if (analysis.count === 0) {
    return null
  }

  if (!mounted) {
    return (
      <section className="mt-6 rounded-2xl bg-sheet px-4 py-4">
        <h2 className="text-lg font-medium tracking-tight">Aperçu</h2>
        <div className="mt-4 h-36 animate-pulse rounded-xl bg-line/40" />
      </section>
    )
  }

  return (
    <section className="mt-6 rounded-2xl bg-sheet px-4 py-4">
      <h2 className="text-lg font-medium tracking-tight">Aperçu</h2>
      <p className="mt-0.5 text-xs text-muted">
        Visualisation des entrées et sorties du mois.
      </p>

      <div className="mt-4 h-40">
        <ResponsiveContainer width="100%" height="100%" debounce={50}>
          <BarChart data={comparisonData} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
            <XAxis dataKey="name" stroke="#4a453e" fontSize={11} />
            <YAxis
              stroke="#4a453e"
              fontSize={11}
              width={48}
              tickFormatter={(v) => formatCents(v as number).replace(" CHF", "")}
            />
            <Tooltip formatter={(value) => formatTooltip(value as number)} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {comparisonData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {(outPostes.length > 0 || inPostes.length > 0) && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {outPostes.length > 0 && (
            <div>
              <h3 className="mb-1 text-xs font-medium text-muted">Sorties par poste</h3>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <PieChart>
                    <Pie
                      data={outPostes}
                      dataKey="cents"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      innerRadius={22}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {outPostes.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[(index + 5) % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatTooltip(value as number)} />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {inPostes.length > 0 && (
            <div>
              <h3 className="mb-1 text-xs font-medium text-muted">Entrées par poste</h3>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <PieChart>
                    <Pie
                      data={inPostes}
                      dataKey="cents"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      innerRadius={22}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {inPostes.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatTooltip(value as number)} />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export const OverviewCharts = memo(OverviewChartsInner)
