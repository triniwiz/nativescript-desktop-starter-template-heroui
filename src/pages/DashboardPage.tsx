import * as React from 'react';
import { useState } from 'react';
import { Avatar, Card, Chip, Pagination, Table, Tabs } from '@heroui/react';
import { AreaChart, BarChart, ChartContainer, ChartLegend, ChartTable, formatNumber, type ChartConfig } from '@/components/chart';

const stats = [
  { label: 'Total revenue', value: '$45,231.89', change: '+20.1%', note: 'from last month', trend: 'success' },
  { label: 'Subscriptions', value: '+2,350', change: '+180.1%', note: 'from last month', trend: 'success' },
  { label: 'Sales', value: '+12,234', change: '+19%', note: 'from last month', trend: 'success' },
  { label: 'Active now', value: '+573', change: '-4%', note: 'since last hour', trend: 'danger' },
] as const;

const sales = [
  { name: 'Olivia Martin', email: 'olivia.martin@email.com', amount: '+$1,999.00', initials: 'OM', color: 'accent' },
  { name: 'Jackson Lee', email: 'jackson.lee@email.com', amount: '+$39.00', initials: 'JL', color: 'success' },
  { name: 'Isabella Nguyen', email: 'isabella.nguyen@email.com', amount: '+$299.00', initials: 'IN', color: 'warning' },
  { name: 'William Kim', email: 'will@email.com', amount: '+$99.00', initials: 'WK', color: 'danger' },
  { name: 'Sofia Davis', email: 'sofia.davis@email.com', amount: '+$39.00', initials: 'SD', color: 'default' },
] as const;

const statuses = ['Paid', 'Pending', 'Unpaid', 'Refunded'] as const;
const orders = Array.from({ length: 20 }, (_, i) => ({
  id: `INV${String(i + 1).padStart(3, '0')}`,
  customer: sales[i % sales.length].name,
  status: statuses[i % statuses.length],
  amount: ((i * 37) % 450) + 50,
}));

const statusColor = { Paid: 'success', Pending: 'warning', Unpaid: 'danger', Refunded: 'default' } as const;

const visitors = [
  { month: 'Jan', desktop: 186, mobile: 80 },
  { month: 'Feb', desktop: 305, mobile: 200 },
  { month: 'Mar', desktop: 237, mobile: 120 },
  { month: 'Apr', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'Jun', desktop: 214, mobile: 140 },
];

const visitorsConfig = {
  desktop: { label: 'Desktop', color: 'var(--chart-1)' },
  mobile: { label: 'Mobile', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const revenue = [
  { month: 'Jan', revenue: 18200 },
  { month: 'Feb', revenue: 21400 },
  { month: 'Mar', revenue: 19800 },
  { month: 'Apr', revenue: 26100 },
  { month: 'May', revenue: 31900 },
  { month: 'Jun', revenue: 45231 },
];

const revenueConfig = {
  revenue: { label: 'Revenue', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const dollars = (value: number) => (value >= 1000 ? `$${formatNumber(value / 1000)}k` : `$${formatNumber(value)}`);

/** A chart with a Table tab beside it, for reading exact values. */
function ChartCard({ title, description, children, table }: { title: string; description: string; children: React.ReactNode; table: React.ReactNode }) {
  return (
    <Card>
      <Card.Header>
        <Card.Title>{title}</Card.Title>
        <Card.Description>{description}</Card.Description>
      </Card.Header>
      <Card.Content>
        <Tabs variant="secondary">
          <Tabs.ListContainer>
            <Tabs.List aria-label={`${title} view`}>
              <Tabs.Tab id="chart">Chart</Tabs.Tab>
              <Tabs.Tab id="table">Table</Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
          <Tabs.Panel id="chart" className="px-0">
            {children}
          </Tabs.Panel>
          <Tabs.Panel id="table" className="px-0">
            {table}
          </Tabs.Panel>
        </Tabs>
      </Card.Content>
    </Card>
  );
}

const PAGE_SIZE = 5;

function Orders() {
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(orders.length / PAGE_SIZE);
  const rows = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <Card>
      <Card.Header>
        <Card.Title>Orders</Card.Title>
        <Card.Description>Recent orders from your store.</Card.Description>
      </Card.Header>
      <Card.Content className="gap-4">
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Orders">
              <Table.Header>
                <Table.Column isRowHeader>Invoice</Table.Column>
                <Table.Column>Customer</Table.Column>
                <Table.Column>Status</Table.Column>
                <Table.Column>
                  <span className="flex-1 text-right text-xs font-medium text-muted">Amount</span>
                </Table.Column>
              </Table.Header>
              <Table.Body>
                {rows.map((order) => (
                  <Table.Row key={order.id} id={order.id}>
                    <Table.Cell className="font-medium">{order.id}</Table.Cell>
                    <Table.Cell>{order.customer}</Table.Cell>
                    <Table.Cell className="items-start">
                      <Chip size="sm" variant="soft" color={statusColor[order.status]}>
                        {order.status}
                      </Chip>
                    </Table.Cell>
                    <Table.Cell className="items-end">{`$${order.amount.toFixed(2)}`}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
        <Pagination>
          <Pagination.Summary>
            {`${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, orders.length)} of ${orders.length}`}
          </Pagination.Summary>
          <Pagination.Content>
            <Pagination.Item>
              <Pagination.Previous isDisabled={page === 1} onPress={() => setPage(page - 1)}>
                <Pagination.PreviousIcon />
              </Pagination.Previous>
            </Pagination.Item>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
              <Pagination.Item key={n}>
                <Pagination.Link isActive={n === page} onPress={() => setPage(n)}>
                  {n}
                </Pagination.Link>
              </Pagination.Item>
            ))}
            <Pagination.Item>
              <Pagination.Next isDisabled={page === pageCount} onPress={() => setPage(page + 1)}>
                <Pagination.NextIcon />
              </Pagination.Next>
            </Pagination.Item>
          </Pagination.Content>
        </Pagination>
      </Card.Content>
    </Card>
  );
}

export function DashboardPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">Welcome back</h1>
        <p className="text-sm text-muted">Here's what's happening with your store today.</p>
      </div>

      <Tabs>
        <Tabs.ListContainer>
          <Tabs.List aria-label="Dashboard">
            <Tabs.Tab id="overview">Overview</Tabs.Tab>
            <Tabs.Tab id="orders">Orders</Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>

        <Tabs.Panel id="overview" className="gap-4 px-0">
          {/* As many 220-wide columns as fit */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220,1fr))] gap-4">
            {stats.map((stat) => (
              <Card key={stat.label} className="gap-2">
                <Card.Header>
                  <Card.Description>{stat.label}</Card.Description>
                </Card.Header>
                <Card.Content>
                  <span className="text-2xl font-semibold text-foreground">{stat.value}</span>
                  <div className="flex flex-row items-center gap-1.5">
                    <Chip size="sm" variant="soft" color={stat.trend}>
                      {stat.change}
                    </Chip>
                    <span className="text-xs text-muted">{stat.note}</span>
                  </div>
                </Card.Content>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(320,1fr))] gap-4">
            <ChartCard
              title="Visitors"
              description="January – June 2026"
              table={<ChartTable config={visitorsConfig} data={visitors} xKey="month" xLabel="Month" />}
            >
              <ChartContainer config={visitorsConfig} className="h-56">
                <BarChart data={visitors} xKey="month" />
              </ChartContainer>
              <ChartLegend config={visitorsConfig} />
            </ChartCard>
            <ChartCard
              title="Revenue"
              description="Up 41.8% on May"
              table={<ChartTable config={revenueConfig} data={revenue} xKey="month" xLabel="Month" valueFormatter={(v) => `$${formatNumber(v)}`} />}
            >
              <ChartContainer config={revenueConfig} className="h-56">
                <AreaChart data={revenue} xKey="month" valueFormatter={dollars} />
              </ChartContainer>
            </ChartCard>
          </div>

          <Card>
            <Card.Header>
              <Card.Title>Recent sales</Card.Title>
              <Card.Description>You made 265 sales this month.</Card.Description>
            </Card.Header>
            <Card.Content className="gap-4">
              {sales.map((sale) => (
                <div key={sale.email} className="flex flex-row items-center gap-3">
                  <Avatar size="sm" color={sale.color} variant="soft">
                    <Avatar.Fallback>{sale.initials}</Avatar.Fallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium text-foreground">{sale.name}</span>
                    <span className="text-xs text-muted">{sale.email}</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">{sale.amount}</span>
                </div>
              ))}
            </Card.Content>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel id="orders" className="px-0">
          <Orders />
        </Tabs.Panel>
      </Tabs>
    </>
  );
}
