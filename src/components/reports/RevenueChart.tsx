import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';

interface RevenueChartProps {
  userId: string;
  serverId: string;
}

export const RevenueChart = ({ userId, serverId }: RevenueChartProps) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [userId, serverId]);

  const fetchData = async () => {
    setLoading(true);

    let query = supabase
      .from('clients')
      .select('*, servers(*)')
      .eq('user_id', userId);

    if (serverId !== 'all') {
      query = query.eq('server_id', serverId);
    }

    const { data: clients, error } = await query;

    if (!error && clients) {
      // Agrupar por mês (últimos 6 meses)
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        months.push({
          month: date.toLocaleDateString('pt-BR', { month: 'short' }),
          grossRevenue: 0,
          netRevenue: 0,
        });
      }

      clients.forEach(client => {
        const clientDate = new Date(client.created_at);
        const monthIndex = months.findIndex(m => {
          const monthDate = new Date();
          monthDate.setMonth(monthDate.getMonth() - (5 - months.indexOf(m)));
          return clientDate.getMonth() === monthDate.getMonth() &&
                 clientDate.getFullYear() === monthDate.getFullYear();
        });

        if (monthIndex !== -1) {
          months[monthIndex].grossRevenue += Number(client.plan_value) || 0;
          
          if (client.servers) {
            const creditValue = Number(client.servers.credit_value) || 0;
            const points = Number(client.points) || 0;
            months[monthIndex].netRevenue += points * creditValue;
          }
        }
      });

      setData(months);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Receita Mensal</CardTitle>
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
        <CardTitle>Receita Mensal</CardTitle>
        <CardDescription>Comparação de receita bruta vs líquida</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="month" 
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Bar 
                dataKey="grossRevenue" 
                fill="hsl(var(--primary))" 
                name="Receita Bruta"
                radius={[8, 8, 0, 0]}
              />
              <Bar 
                dataKey="netRevenue" 
                fill="hsl(var(--accent))" 
                name="Receita Líquida"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
