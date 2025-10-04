import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Users, TrendingUp, DollarSign, Server } from 'lucide-react';
import { RevenueChart } from '@/components/reports/RevenueChart';
import { ClientsChart } from '@/components/reports/ClientsChart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ReportStats {
  activeClients: number;
  inactiveClients: number;
  totalClients: number;
  growthPercentage: number;
  grossRevenue: number;
  netRevenue: number;
}

const Reports = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [servers, setServers] = useState<any[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>('all');
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!user && !loading) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchServers();
      fetchStats();
    }
  }, [user, selectedServer]);

  const fetchServers = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('servers')
      .select('*')
      .eq('user_id', user.id);

    if (!error && data) {
      setServers(data);
    }
  };

  const fetchStats = async () => {
    if (!user) return;
    setLoadingStats(true);

    try {
      // Buscar clientes
      let clientsQuery = supabase
        .from('clients')
        .select('*, servers(*)')
        .eq('user_id', user.id);

      if (selectedServer !== 'all') {
        clientsQuery = clientsQuery.eq('server_id', selectedServer);
      }

      const { data: clients, error: clientsError } = await clientsQuery;

      if (clientsError) throw clientsError;

      // Calcular estatísticas
      const activeClients = clients?.filter(c => c.status === 'active').length || 0;
      const inactiveClients = clients?.filter(c => c.status === 'inactive').length || 0;
      const totalClients = clients?.length || 0;

      // Calcular crescimento (últimos 30 dias vs 30 dias anteriores)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      const recentClients = clients?.filter(c => 
        new Date(c.created_at) >= thirtyDaysAgo
      ).length || 0;

      const previousClients = clients?.filter(c => 
        new Date(c.created_at) >= sixtyDaysAgo && 
        new Date(c.created_at) < thirtyDaysAgo
      ).length || 0;

      const growthPercentage = previousClients > 0 
        ? ((recentClients - previousClients) / previousClients) * 100 
        : 0;

      // Calcular receita
      const grossRevenue = clients?.reduce((sum, client) => {
        return sum + (Number(client.plan_value) || 0);
      }, 0) || 0;

      // Receita líquida: baseada nos pontos e valor do crédito do servidor
      const netRevenue = clients?.reduce((sum, client) => {
        if (!client.servers) return sum;
        const creditValue = Number(client.servers.credit_value) || 0;
        const points = Number(client.points) || 0;
        return sum + (points * creditValue);
      }, 0) || 0;

      setStats({
        activeClients,
        inactiveClients,
        totalClients,
        growthPercentage,
        grossRevenue,
        netRevenue,
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary">Carregando...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-primary/10 bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/dashboard')}>
              ← Voltar
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <span className="text-primary-foreground font-bold">G+</span>
              </div>
              <span className="text-xl font-bold">Relatórios</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Select value={selectedServer} onValueChange={setSelectedServer}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por servidor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Servidores</SelectItem>
                {servers.map((server) => (
                  <SelectItem key={server.id} value={server.id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: server.color }}
                      />
                      {server.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        {loadingStats ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-primary">Carregando estatísticas...</div>
          </div>
        ) : (
          <>
            {/* Indicadores em Destaque */}
            <div className="grid gap-6 md:grid-cols-3 mb-8">
              <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50 shadow-[var(--shadow-elegant)]">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Faturamento Bruto</CardTitle>
                  <DollarSign className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    R$ {stats?.grossRevenue.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Receita líquida: R$ {stats?.netRevenue.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50 shadow-[var(--shadow-elegant)]">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
                  <Users className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {stats?.activeClients}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats?.inactiveClients} inativos
                  </p>
                </CardContent>
              </Card>

              <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50 shadow-[var(--shadow-elegant)]">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Crescimento</CardTitle>
                  <TrendingUp className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${stats && stats.growthPercentage >= 0 ? 'text-primary' : 'text-destructive'}`}>
                    {stats?.growthPercentage.toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Últimos 30 dias
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Gráficos */}
            <div className="grid gap-6 md:grid-cols-2 mb-8">
              <ClientsChart userId={user.id} serverId={selectedServer} />
              <RevenueChart userId={user.id} serverId={selectedServer} />
            </div>

            {/* Detalhamento */}
            <Card>
              <CardHeader>
                <CardTitle>Resumo Financeiro</CardTitle>
                <CardDescription>Análise de receita bruta x líquida</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
                    <span className="font-medium">Receita Bruta (Planos)</span>
                    <span className="text-xl font-bold text-primary">
                      R$ {stats?.grossRevenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
                    <span className="font-medium">Receita Líquida (Créditos)</span>
                    <span className="text-xl font-bold text-accent">
                      R$ {stats?.netRevenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-primary/10 rounded-lg border border-primary/20">
                    <span className="font-medium">Margem</span>
                    <span className="text-xl font-bold">
                      R$ {((stats?.grossRevenue || 0) - (stats?.netRevenue || 0)).toFixed(2)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
};

export default Reports;
