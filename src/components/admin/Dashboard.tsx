import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  ShoppingBag,
  Package,
  Users,
  ChartNoAxesColumnIncreasing,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Tag,
  ShoppingCart,
  FilePenLine,
  ExternalLink,
  Star,
  UserPlus,
  Pencil,
  AlertCircle,
  CalendarDays,
} from "lucide-react";
import { useAdminData } from "./AdminState";
import { categorySales as categoryTemplate, money } from "./data";
import { salesMetrics } from "@/lib/commerce/model";
export function Status({ value }: { value: string }) {
  return (
    <span className={`admin-status status-${value.toLowerCase().replace(/\s/g, "-")}`}>
      {value}
    </span>
  );
}
export function CardHeading({ title, to }: { title: string; to?: string }) {
  return (
    <div className="admin-card-heading">
      <h2>{title}</h2>
      {to && (
        <Link to="/admin/$section" params={{ section: to }}>
          View All <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}
export function SalesChart({
  range,
  setRange,
}: {
  range: string;
  setRange: (range: string) => void;
}) {
  const { data } = useAdminData();
  const metrics = salesMetrics(data.orders, range);
  return (
    <section className="admin-card admin-sales">
      <div className="admin-card-heading">
        <h2>Sales Overview</h2>
        <select aria-label="Sales period" value={range} onChange={(e) => setRange(e.target.value)}>
          {["Last 7 Days", "Last 30 Days", "Last 90 Days", "This Year"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div className="admin-chart-total">
        {money(metrics.revenue)}
        <span>Verified paid orders</span>
      </div>
      <div className="admin-line-chart" aria-label={`Paid sales for ${range}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={metrics.sales} margin={{ top: 16, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="0" vertical={false} stroke="#eeeae3" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94918a" }}
              minTickGap={20}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94918a" }}
              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            />
            <Tooltip
              formatter={(value) => [money(Number(value)), "Sales"]}
              contentStyle={{ border: "1px solid #e8e1d7", borderRadius: 8, fontSize: 12 }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#b88a48"
              strokeWidth={1.7}
              fill="#f4e9d6"
              fillOpacity={0.7}
              dot={{ r: 2, fill: "#b88a48", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
export function Dashboard() {
  const { data } = useAdminData();
  const [range, setRange] = useState("Last 30 Days");
  const metrics = salesMetrics(data.orders, range);
  const revenueByCategory = metrics.paid
    .flatMap((o) => o.items)
    .reduce<Record<string, number>>((a, i) => {
      a[i.category] = (a[i.category] ?? 0) + i.quantity * i.unit_price;
      return a;
    }, {});
  const categoryTotal = Object.values(revenueByCategory).reduce((a, b) => a + b, 0);
  const categorySales = [...categoryTemplate, ...Object.keys(revenueByCategory).filter(name=>!categoryTemplate.some(c=>c.name===name)).map(name=>({name,color:"#A97A36",value:0}))].map((c) => ({
    ...c,
    value: categoryTotal ? Math.round(((revenueByCategory[c.name] ?? 0) / categoryTotal) * 100) : 0,
  }));
  const visitRows = data.visits.filter((v) => v.day >= metrics.sales[0]!.date);
  const visitTotal = visitRows.reduce((n, v) => n + v.visits, 0);
  const countries = Object.entries(
    visitRows.reduce<Record<string, number>>((a, v) => {
      a[v.country] = (a[v.country] ?? 0) + v.visits;
      return a;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([c, n]) => [c, Math.round((n / Math.max(1, visitTotal)) * 100)] as [string, number]);
  const kpis = [
    ["Total Revenue", money(metrics.revenue), "0%", ShoppingBag],
    ["Total Orders", String(metrics.orders), "0%", Package],
    ["Total Customers", String(metrics.customers), "0%", Users],
    ["Average Order Value", money(metrics.average), "0%", ChartNoAxesColumnIncreasing],
  ] as const;
  const quick = [
    ["Add Product", "products", Plus],
    ["Create Discount", "discounts", Tag],
    ["Manage Orders", "orders", ShoppingCart],
    ["Manage Customers", "customers", Users],
    ["Create Blog Post", "blog", FilePenLine],
  ] as const;
  return (
    <>
      <section className="admin-intro">
        <div>
          <p className="admin-greeting">Good morning,</p>
          <h1>Super Admin.</h1>
          <p>Here’s what’s happening with your VOIX store today.</p>
        </div>
        <div className="admin-date">
          <CalendarDays size={15} />
          <select
            aria-label="Dashboard date range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            {["Last 7 Days", "Last 30 Days", "Last 90 Days", "This Year"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <small>Live store data</small>
        </div>
      </section>
      <div className="admin-kpis">
        {kpis.map(([label, value, growth, Icon]) => (
          <section className="admin-card admin-kpi" key={label}>
            <div className="admin-kpi-icon">
              <Icon size={23} strokeWidth={1.3} />
            </div>
            <div>
              <p>{label}</p>
              <strong>{value}</strong>
              <small>Selected period</small>
            </div>
          </section>
        ))}
      </div>
      <div className="admin-chart-grid">
        <SalesChart range={range} setRange={setRange} />
        <section className="admin-card">
          <CardHeading title="Sales by Category" to="analytics" />
          <div className="admin-category">
            <div className="admin-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    dataKey="value"
                    innerRadius="63%"
                    outerRadius="90%"
                    paddingAngle={0}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {categorySales.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                <strong>{money(categoryTotal)}</strong>
                <small>Total Sales</small>
              </div>
            </div>
            <ul>
              {categorySales.map((c) => (
                <li key={c.name}>
                  <i style={{ background: c.color }} />
                  <span>{c.name}</span>
                  <b>{c.value}%</b>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <div className="admin-two-col">
        <section className="admin-card">
          <CardHeading title="Recent Orders" to="orders" />
          <div className="admin-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Products</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.length === 0 && (
                  <tr>
                    <td colSpan={5}>No orders yet.</td>
                  </tr>
                )}
                {data.orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link
                        to="/admin/$section"
                        params={{ section: "orders" }}
                        search={{ q: o.reference }}
                      >
                        {o.reference}
                      </Link>
                    </td>
                    <td>{o.customer}</td>
                    <td>
                      <img className="admin-thumb" src={o.image} alt="Ordered fragrance" />
                    </td>
                    <td>{money(o.total)}</td>
                    <td>
                      <Status value={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="admin-card">
          <CardHeading title="Top Selling Products" to="products" />
          <div className="admin-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product</th>
                  <th>Sales</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {!data.products.some((p) => p.sales > 0) && (
                  <tr>
                    <td colSpan={4}>No sales yet.</td>
                  </tr>
                )}
                {data.products
                  .filter((p) => p.sales > 0)
                  .slice()
                  .sort((a, b) => b.sales - a.sales)
                  .slice(0, 5)
                  .map((p, i) => (
                    <tr key={p.id}>
                      <td>
                        <span className="admin-rank">{i + 1}</span>
                      </td>
                      <td>
                        <Link
                          className="admin-product-cell"
                          to="/admin/$section"
                          params={{ section: "products" }}
                          search={{ q: p.name }}
                        >
                          <img className="admin-thumb" src={p.image} alt="" />
                          {p.name}
                        </Link>
                      </td>
                      <td>{p.sales}</td>
                      <td>{money(p.revenue)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <div className="admin-two-col">
        <section className="admin-card">
          <CardHeading title="New Customers" to="customers" />
          <div className="admin-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.customers.length === 0 && (
                  <tr>
                    <td colSpan={3}>No customers yet.</td>
                  </tr>
                )}
                {data.customers.slice(0, 5).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="admin-product-cell">
                        <span className="admin-initial">{c.name[0]}</span>
                        {c.name}
                      </span>
                    </td>
                    <td className="admin-muted">{c.email}</td>
                    <td>{c.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="admin-card">
          <CardHeading title="Visitors Overview" to="analytics" />
          <div className="admin-chart-total">
            {visitTotal}
            <span>Daily unique visits · approximate</span>
          </div>
          <div className="admin-countries">
            {countries.map(([name, percentage]) => (
              <div key={name}>
                <span>{name}</span>
                <div>
                  <i style={{ width: `${percentage}%` }} />
                </div>
                <b>{percentage}%</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="admin-two-col">
        <section className="admin-card">
          <CardHeading title="Quick Actions" />
          <div className="admin-quick-actions">
            {quick.map(([label, section, Icon]) => (
              <Link key={label} to="/admin/$section" params={{ section }}>
                <Icon size={18} strokeWidth={1.5} />
                {label}
              </Link>
            ))}
            <Link to="/">
              <ExternalLink size={18} strokeWidth={1.5} />
              View Website
            </Link>
          </div>
        </section>
        <section className="admin-card">
          <CardHeading title="Recent Activity" to="system-logs" />
          {data.activity.length === 0 && <p className="admin-muted">No recent activity.</p>}
          <ul className="admin-activity">
            {data.activity.slice(0, 5).map((item, i) => {
              const Icon = [ShoppingBag, Star, UserPlus, Pencil, AlertCircle][i]!;
              return (
                <li key={`${item}-${i}`}>
                  <span>
                    <Icon size={15} />
                  </span>
                  <div>
                    {item}
                    <small>Recorded in Supabase</small>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
