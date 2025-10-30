import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DollarSign, Users, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { differenceInCalendarDays, addDays, format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/DashboardLayout';

interface Stats {
  netRevenueMonth: number;
  totalClients: number;
  growthPercentage: number;
  creditExpenseMonth?: number;
  grossRevenueMonth?: number;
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
  const queryClient = useQueryClient();
  const [stats, setStats] = useState<Stats>({
    netRevenueMonth: 0,
    totalClients: 0,
    growthPercentage: 0,
    creditExpenseMonth: 0,
    grossRevenueMonth: 0,
  });
  const [upcomingClients, setUpcomingClients] = useState<UpcomingClient[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (user) {
      fetchStatsAndClients();
    }
  }, [user, currentMonth]);

  useEffect(() => {
    if (user) {
      const channel = supabase
        .channel('clients-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, () => {
          fetchStatsAndClients();
        })
        .subscribe();
      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchStatsAndClients = async () => {
    if (!user) return;
    
    const { data: allClients, error: clientsError } = await supabase
      .from('clients')
      .select('*, server:servers(credit_value)')
      .eq('user_id', user.id);

    if (clientsError || !allClients) {
      toast({ title: 'Erro ao buscar dados', variant: 'destructive' });
      return;
    }

    const today = new Date();
    const startOfSelectedMonth = startOfMonth(currentMonth);
    const endOfSelectedMonth = endOfMonth(currentMonth);

    const clientsInSelectedMonth = allClients.filter(c => {
        if (!c.plan_due_date) return false;
        const dueDate = new Date(c.plan_due_date + 'T00:00:00');
        return dueDate >= startOfSelectedMonth && dueDate <= endOfSelectedMonth;
    });

    const grossRevenueMonth = clientsInSelectedMonth.reduce((sum, c) => sum + (Number(c.plan_value) || 0), 0);
    const creditExpenseMonth = clientsInSelectedMonth.reduce((sum, c: any) => sum + ((c.server?.credit_value || 0) * (c.points || 0)), 0);
    const netRevenueMonth = grossRevenueMonth - creditExpenseMonth;

    const totalClients = allClients.length;
    const lastMonthStartDate = startOfMonth(subMonths(today, 1));
    const clientsCreatedBeforeLastMonth = allClients.filter(c => new Date(c.created_at) < lastMonthStartDate).length;
    const growthPercentage = clientsCreatedBeforeLastMonth > 0 ? ((totalClients - clientsCreatedBeforeLastMonth) / clientsCreatedBeforeLastMonth) * 100 : totalClients > 0 ? 100 : 0;

    setStats({
      netRevenueMonth,
      totalClients,
      growthPercentage,
      creditExpenseMonth,
      grossRevenueMonth,
    });

    const clientsWithDays = clientsInSelectedMonth.map(client => {
      const dueDate = new Date(client.plan_due_date + 'T00:00:00');
      const daysUntilDue = differenceInCalendarDays(dueDate, new Date());
      return { ...client, daysUntilDue };
    }).sort((a, b) => new Date(a.plan_due_date).getTime() - new Date(b.plan_due_date).getTime());

    setUpcomingClients(clientsWithDays as UpcomingClient[]);
  };

  const handleRenew = async (client: UpcomingClient) => {
    const currentDueDate = new Date(client.plan_due_date + 'T00:00:00');
    const newDueDate = addDays(currentDueDate, 30);
    const formattedNewDate = format(newDueDate, 'yyyy-MM-dd');

    const { error } = await supabase
      .from('clients')
      .update({ plan_due_date: formattedNewDate })
      .eq('id', client.id);

    if (error) {
      toast({ title: 'Erro ao renovar', description: 'Não foi possível atualizar a data de vencimento.', variant: 'destructive' });
    } else {
      toast({ title: 'Cliente renovado!', description: `${client.name} foi renovado por mais 30 dias.` });
      fetchStatsAndClients();
    }
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const formatPhone = (phone: string) => {
    if (!phone) return '-';
    if (phone.length === 11) return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    return phone;
  };

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const monthLabel = format(currentMonth, 'MMMM \'de\' yyyy', { locale: ptBR });

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Bem-vindo, {user?.user_metadata?.full_name || user?.email}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Faturamento Bruto Mensal</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.grossRevenueMonth || 0)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Despesa com Créditos Mensal</CardTitle>
              <DollarSign className="w-4 h-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{formatCurrency(stats.creditExpenseMonth || 0)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Faturamento Líquido Mensal</CardTitle>
              <DollarSign className="w-4 h-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.netRevenueMonth)}</div>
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
                {stats.growthPercentage >= 0 ? '+' : ''}
                {stats.growthPercentage.toFixed(1)}% nos últimos 30 dias
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Vencimentos do Mês</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={goToPreviousMonth}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-sm font-medium w-32 text-center capitalize">{monthLabel}</span>
                <Button variant="outline" size="icon" onClick={goToNextMonth}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingClients.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum vencimento para {monthLabel}</p>
              ) : (
                upcomingClients.map(client => (
                  <div key={client.id} className={`flex items-center justify-between p-3 rounded-lg border ${client.daysUntilDue <= 0 ? 'bg-red-500/10 border-red-500/50' : client.daysUntilDue <= 3 ? 'bg-yellow-500/10 border-yellow-500/50' : 'bg-card border-border'}`}>
                    <div className="flex-1">
                      <div className="font-medium">{client.name}</div>
                      <div className="text-sm text-muted-foreground">{formatPhone(client.whatsapp || '')}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-sm font-medium">{new Date(client.plan_due_date + 'T00:00:00').toLocaleDateString('pt-BR')}</div>
                        <div className="text-xs text-muted-foreground">
                           {client.daysUntilDue < 0 ? `Vencido há ${Math.abs(client.daysUntilDue)} dias` : client.daysUntilDue === 0 ? 'Vence hoje' : client.daysUntilDue === 1 ? 'Vence amanhã' : `Faltam ${client.daysUntilDue} dias`}
                        </div>
                      </div>
                      <Button variant="outline" size="icon" onClick={() => handleRenew(client)}>
                        <CalendarPlus className="h-4 w-4" />
                      </Button>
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