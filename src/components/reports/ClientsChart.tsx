import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';

interface ClientsChartProps {
  userId: string;
  serverId: string;
}

export const ClientsChart = ({ userId, serverId }: ClientsChartProps) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [userId, serverId]);

  const fetchData = async () => {
    setLoading(true);

    let query = supabase
      .from('clients')
      .select('status')
      .eq('user_id', userId);

    if (serverId !== 'all') {
      query = query.eq('server_id', serverId);
    }

    const { data: clients, error } = await query;

    if (!error && clients) {
      const statusCounts = clients.reduce((acc: any, client) => {
        acc[client.status] = (acc[client.status] || 0) + 1;
        return acc;
      }, {});

      const chartData = [
        { name: 'Ativos', value: statusCounts.active || 0, color: 'hsl(var(--primary))' },
        { name: 'Inativos', value: statusCounts.inactive || 0, color: 'hsl(var(--muted-foreground))' },
        { name: 'Bloqueados', value: statusCounts.blocked || 0, color: 'hsl(var(--destructive))' },
      ].filter(item => item.value > 0);

      setData(chartData);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status de Clientes</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <div className="animate-pulse text-muted-foreground">Carregando...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status de Clientes</CardTitle>
        <CardDescription>Distribuição de clientes por status</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="hsl(var(--primary))"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
