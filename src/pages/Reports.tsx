import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Users, TrendingUp, DollarSign, CalendarCheck } from 'lucide-react';
import { RevenueChart } from '@/components/reports/RevenueChart';
import { ClientsChart } from '@/components/reports/ClientsChart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DashboardLayout } from '@/components/DashboardLayout';
import { isToday, isFuture, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';

interface ReportStats {
  activeClients: number;
  inactiveClients: number;
  totalClients: number;
  growthPercentage: number;
  grossRevenue: number;
  netRevenue: number;
  dailyRenewalsValue: number;
  monthlyProjectionValue: number;
}

const Reports = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [servers, setServers] = useState<any[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>('all');
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (user) {
      fetchServers();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
        fetchStats();
    }
  }, [user, selectedServer]);

  const fetchServers = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('servers').select('*').eq('user_id', user.id);
    if (!error && data) setServers(data);
  };

  const fetchStats = async () => {
    if (!user) return;
    setLoadingStats(true);

    try {
      let clientsQuery = supabase.from('clients').select('*, servers(*)').eq('user_id', user.id);
      if (selectedServer !== 'all') {
        clientsQuery = clientsQuery.eq('server_id', selectedServer);
      }
      const { data: clients, error: clientsError } = await clientsQuery;
      if (clientsError) throw clientsError;
      if (!clients) return;

      const activeClients = clients.filter(c => c.status === 'active').length || 0;
      const inactiveClients = clients.filter(c => c.status === 'inactive').length || 0;
      const totalClients = clients.length || 0;

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      const recentClients = clients.filter(c => new Date(c.created_at) >= thirtyDaysAgo).length || 0;
      const previousClients = clients.filter(c => new Date(c.created_at) >= sixtyDaysAgo && new Date(c.created_at) < thirtyDaysAgo).length || 0;
      const growthPercentage = previousClients > 0 ? ((recentClients - previousClients) / previousClients) * 100 : recentClients > 0 ? 100 : 0;

      const grossRevenue = clients.reduce((sum, client) => sum + (Number(client.plan_value) || 0), 0) || 0;
      const netRevenue = clients.reduce((sum, client) => {
        if (!client.servers) return sum;
        return sum + ((Number(client.servers.credit_value) || 0) * (Number(client.points) || 0));
      }, 0) || 0;

      const today = new Date();
      const dailyRenewalsValue = clients
        .filter(c => c.plan_due_date && isToday(new Date(c.plan_due_date + 'T00:00:00')))
        .reduce((sum, c) => sum + (Number(c.plan_value) || 0), 0);
        
      const monthlyProjectionValue = clients
        .filter(c => {
            if (!c.plan_due_date) return false;
            const dueDate = new Date(c.plan_due_date + 'T00:00:00');
            return (isFuture(dueDate) || isToday(dueDate)) && isSameMonth(dueDate, today);
        })
        .reduce((sum, c) => sum + (Number(c.plan_value) || 0), 0);

      setStats({
        activeClients,
        inactiveClients,
        totalClients,
        growthPercentage,
        grossRevenue,
        netRevenue,
        dailyRenewalsValue,
        monthlyProjectionValue
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Relatórios</h1>
            <p className="text-muted-foreground">Visualize indicadores e estatísticas do seu negócio</p>
          </div>
          <Select value={selectedServer} onValueChange={setSelectedServer}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filtrar por servidor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Servidores</SelectItem>
              {servers.map((server) => (
                <SelectItem key={server.id} value={server.id}>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: server.color }} />{server.name}</div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {loadingStats ? (
          <div className="flex items-center justify-center py-20"><div className="animate-pulse text-primary">Carregando estatísticas...</div></div>
        ) : (
          <div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Recebido Hoje</CardTitle>
                        <CalendarCheck className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {/* CORRIGIDO: Removida a classe text-primary */}
                        <div className="text-3xl font-bold">R$ {stats?.dailyRenewalsValue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground mt-1">Soma dos planos com vencimento hoje.</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Projeção do Mês</CardTitle>
                        <TrendingUp className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">R$ {stats?.monthlyProjectionValue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground mt-1">A receber até o final do mês.</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
                        <Users className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {/* CORRIGIDO: Removida a classe text-primary */}
                        <div className="text-3xl font-bold">{stats?.activeClients}</div>
                        <p className="text-xs text-muted-foreground mt-1">{stats?.inactiveClients} inativos</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Faturamento Bruto Total</CardTitle>
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {/* CORRIGIDO: Removida a classe text-primary */}
                        <div className="text-3xl font-bold">R$ {stats?.grossRevenue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground mt-1">Receita líquida: R$ {stats?.netRevenue.toFixed(2)}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 mb-8">
              <ClientsChart userId={user!.id} serverId={selectedServer} />
              <RevenueChart userId={user!.id} serverId={selectedServer} />
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Reports;