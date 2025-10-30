import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { differenceInCalendarDays } from 'date-fns';

export const useNotificationsQuery = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['active-notifications', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Passo 1: Buscar todas as configurações de notificação ativas do usuário.
      const { data: settings, error: settingsError } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (settingsError) throw settingsError;
      if (!settings || settings.length === 0) return [];

      // Passo 2: Pegar os IDs de todos os clientes dessas configurações.
      const clientIds = [...new Set(settings.map(s => s.client_id))];
      if (clientIds.length === 0) return [];
      
      // Passo 3: Buscar os dados de todos esses clientes de uma só vez.
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('id, name, plan_due_date')
        .in('id', clientIds);

      if (clientsError) throw clientsError;
      if (!clients) return [];

      // Mapeia clientes por ID para fácil acesso.
      const clientsById = new Map(clients.map(c => [c.id, c]));

      // Passo 4: Combinar os dados e gerar os alertas.
      const today = new Date();
      const alerts: any[] = [];
      settings.forEach((setting) => {
        const client = clientsById.get(setting.client_id);
        if (!client?.plan_due_date) return;
        
        const dueDate = new Date(client.plan_due_date + 'T00:00:00');
        const daysUntil = differenceInCalendarDays(dueDate, today);
        
        let message = '';
        let type = '';
        const customDays = setting.notify_custom_days_before;

        if (daysUntil < 0 && (setting.notify_on_due_date || setting.notify_1_day_before || setting.notify_3_days_before || customDays)) {
          message = `Vencido há ${Math.abs(daysUntil)} dia(s)`;
          type = 'overdue';
        } else if (daysUntil === 0 && setting.notify_on_due_date) {
          message = 'Vence hoje';
          type = 'due';
        } else if (daysUntil === 1 && setting.notify_1_day_before) {
          message = 'Vence amanhã';
          type = '1-day';
        } else if (daysUntil === 3 && setting.notify_3_days_before) {
          message = 'Vence em 3 dias';
          type = '3-days';
        } else if (customDays !== null && daysUntil === customDays) {
          message = `Vence em ${customDays} dias`;
          type = 'custom';
        }
        
        if (message) {
          alerts.push({ ...setting, client, message, type, daysUntil });
        }
      });
      
      return alerts.sort((a, b) => a.daysUntil - b.daysUntil);
    },
    enabled: !!user,
    refetchOnWindowFocus: true,
  });
};