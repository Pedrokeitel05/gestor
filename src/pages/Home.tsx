import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DashboardLayout } from '@/components/DashboardLayout';

interface Stats {
  netRevenue: number;
  totalClients: number;
  growthPercentage: number;
  creditExpense?: number;
  grossRevenue?: number;
}

interface UpcomingClient {
  id: string;
  name: string;
  whatsapp: string;
  plan_due_date: string;
  daysUntilDue: number;
}

const Home = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    netRevenue: 0,
    totalClients: 0,
    growthPercentage: 0,
    creditExpense: 0,
    grossRevenue: 0,
  });
  const [upcomingClients, setUpcomingClients] = useState<UpcomingClient[]>([]);

  useEffect(() => {
    if (user) {
      fetchStats();
      fetchUpcomingClients();
      
      // Subscribe to changes in clients table
      const channel = supabase
        .channel('clients-changes')
        .on('postgres_changes', 
          { event: '*', schema: 'public', table: 'clients' }, 
          () => {
            fetchStats();
            fetchUpcomingClients();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchStats = async () => {
    const { data: clients } = await supabase
      .from('clients')
      .select('plan_value, created_at, status, points, server_id, server:servers(credit_value)')
      .eq('user_id', user?.id);

    if (!clients) return;

    // Calcular faturamento bruto (soma dos planos ativos multiplicado pelos pontos)
    const grossRevenue = clients
      .filter(c => c.status === 'active')
      .reduce((sum, c) => sum + ((Number(c.plan_value) || 0) * (c.points || 1)), 0);

    // Calcular despesa com créditos
    const creditExpense = clients
      .filter(c => c.status === 'active')
      .reduce((sum: number, c: any) => {
        const serverCreditValue = c.server?.credit_value || 0;
        return sum + (serverCreditValue * (c.points || 0));
      }, 0);

    // Faturamento líquido = bruto - despesa com créditos
    const netRevenue = grossRevenue - creditExpense;

    // Total de clientes
    const totalClients = clients.length;

    // Calcular crescimento (comparando com mês anterior)
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    
    const clientsLastMonth = clients.filter(c => 
      new Date(c.created_at) < lastMonth
    ).length;
    
    const growthPercentage = clientsLastMonth > 0
      ? ((totalClients - clientsLastMonth) / clientsLastMonth) * 100
      : 0;

    setStats({ netRevenue, totalClients, growthPercentage, creditExpense, grossRevenue });
  };

  const fetchUpcomingClients = async () => {
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const { data: clients } = await supabase
      .from('clients')
      .select('id, name, whatsapp, plan_due_date')
      .eq('user_id', user?.id)
      .eq('status', 'active')
      .gte('plan_due_date', now.toISOString().split('T')[0])
      .lte('plan_due_date', endOfMonth.toISOString().split('T')[0])
      .order('plan_due_date', { ascending: true });

    if (!clients) return;

    const clientsWithDays = clients.map(client => {
      const dueDate = new Date(client.plan_due_date);
      const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { ...client, daysUntilDue };
    });

    setUpcomingClients(clientsWithDays);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatPhone = (phone: string) => {
    if (!phone) return '-';
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Bem-vindo, {user?.user_metadata?.full_name || user?.email}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Faturamento Bruto</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.grossRevenue || 0)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Despesa com Créditos</CardTitle>
              <DollarSign className="w-4 h-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {formatCurrency(stats.creditExpense || 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Faturamento Líquido</CardTitle>
              <DollarSign className="w-4 h-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.netRevenue)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClients}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.growthPercentage > 0 ? '+' : ''}
                {stats.growthPercentage.toFixed(1)}% este mês
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Vencimentos do Mês</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingClients.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum vencimento próximo</p>
              ) : (
                upcomingClients.map(client => (
                  <div
                    key={client.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      client.daysUntilDue <= 3
                        ? 'bg-yellow-500/10 border-yellow-500/50'
                        : 'bg-card border-border'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="font-medium">{client.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatPhone(client.whatsapp || '')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {new Date(client.plan_due_date).toLocaleDateString('pt-BR')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {client.daysUntilDue === 0
                          ? 'Vence hoje'
                          : client.daysUntilDue === 1
                          ? 'Vence amanhã'
                          : `${client.daysUntilDue} dias`}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Home;
