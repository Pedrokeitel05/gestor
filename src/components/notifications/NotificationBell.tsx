import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Bell, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useNotificationsQuery } from '@/hooks/useNotifications';

export const NotificationBell = () => {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useNotificationsQuery();

  const dismissMutation = useMutation({
    mutationFn: async (notification: any) => {
      const updateData: { [key: string]: boolean | null } = {};
      if (notification.type === '3-days') updateData.notify_3_days_before = false;
      if (notification.type === '1-day') updateData.notify_1_day_before = false;
      if (notification.type === 'due' || notification.type === 'overdue') {
        updateData.notify_on_due_date = false;
        updateData.notify_1_day_before = false;
        updateData.notify_3_days_before = false;
      }
      if (notification.type === 'custom') updateData.notify_custom_days_before = null;

      const { error } = await supabase.from('notification_settings').update(updateData).eq('id', notification.id);
      if (error) throw error;
      return { dismissedId: notification.id, dismissedType: notification.type };
    },
    // ATUALIZAÇÃO OTIMISTA ACONTECE AQUI
    onMutate: async (dismissedNotification) => {
      // Cancela qualquer busca em andamento para não sobrescrever a nossa atualização otimista
      await queryClient.cancelQueries({ queryKey: ['active-notifications'] });

      // Guarda o estado anterior caso precisemos reverter
      const previousNotifications = queryClient.getQueryData(['active-notifications']);

      // Remove otimisticamente a notificação da lista
      queryClient.setQueryData(['active-notifications'], (oldData: any) => {
        if (!oldData) return [];
        return oldData.filter((n: any) => !(n.id === dismissedNotification.id && n.type === dismissedNotification.type));
      });

      // Retorna o estado anterior
      return { previousNotifications };
    },
    // Se a mutação falhar, reverte para o estado anterior
    onError: (err, variables, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(['active-notifications'], context.previousNotifications);
      }
      toast({ title: 'Erro ao descartar', description: 'Não foi possível descartar a notificação.', variant: 'destructive' });
    },
    // No final, seja sucesso ou erro, busca os dados mais recentes do servidor
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['active-notifications'] });
    },
    onSuccess: () => {
        toast({ title: 'Notificação descartada' });
    }
  });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {notifications && notifications.length > 0 && (
            <span className="absolute top-2 right-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Notificações</h4>
            <p className="text-sm text-muted-foreground">Vencimentos recentes.</p>
          </div>
          <div className="grid gap-2">
            {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
            {!isLoading && notifications?.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma notificação nova.</p>
            )}
            {notifications?.map((item) => (
              <div key={item.id + item.type} className="group grid grid-cols-[1fr_auto] items-start gap-3">
                <div>
                  <p className="text-sm font-medium leading-none">{item.client.name}</p>
                  <p className="text-sm text-muted-foreground">{item.message}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => dismissMutation.mutate(item)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};