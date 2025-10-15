import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

interface Notification {
  clientName: string;
  daysUntilDue: number;
  dueDate: string;
  type: string;
}

export const NotificationToast = () => {
  const { user } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [currentNotification, setCurrentNotification] = useState<Notification | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastNotificationRef = useRef<string>('');

  const { data: notifications = [] } = useQuery({
    queryKey: ['notification-alerts', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data: settings } = await supabase
        .from('notification_settings')
        .select(`
          *,
          client:client_id (
            id,
            name,
            plan_due_date
          )
        `)
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!settings) return [];

      const now = new Date();
      const alerts: Notification[] = [];

      settings.forEach((setting: any) => {
        if (!setting.client?.plan_due_date) return;

        const dueDate = new Date(setting.client.plan_due_date);
        const diffTime = dueDate.getTime() - now.getTime();
        const daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let shouldNotify = false;
        let type = '';

        if (daysUntilDue === 3 && setting.notify_3_days_before) {
          shouldNotify = true;
          type = '3_days';
        } else if (daysUntilDue === 1 && setting.notify_1_day_before) {
          shouldNotify = true;
          type = '1_day';
        } else if (daysUntilDue === 0 && setting.notify_on_due_date) {
          shouldNotify = true;
          type = 'due';
        } else if (daysUntilDue < 0) {
          shouldNotify = true;
          type = 'overdue';
        }

        if (shouldNotify) {
          alerts.push({
            clientName: setting.client.name,
            daysUntilDue,
            dueDate: setting.client.plan_due_date,
            type,
          });
        }
      });

      return alerts;
    },
    refetchInterval: 60000, // Check every minute
    enabled: !!user,
  });

  useEffect(() => {
    if (notifications.length > 0) {
      const notificationKey = notifications.map(n => `${n.clientName}-${n.type}`).join(',');
      
      if (notificationKey !== lastNotificationRef.current) {
        lastNotificationRef.current = notificationKey;
        setCurrentNotification(notifications[0]);
        setShowDialog(true);
        
        // Play notification sound
        if (!audioRef.current) {
          audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjGH0fPTgjMGHm7A7+OZVREKE2S66OywYhwGN4fT8tKCNQYhbMDu45JPCBNUMO7yrF0fBjSM1/LPejYGImS+7+WTTwsQU6Xn7bNhHAY3jdTxzn43ByBrvO7mnVIKD1Gf4+2yYBwHNoXL8tN8OwciZrXs5qBUCg5Om+PtsWAdBjJ/x/HUgj4IJGSv6+mgVwkNTZbi6rJfHQYxe8Pw0oM8CCNaqOrkqFgKDUp+4+iwXx0FL3S18dWDQAokWKLm6qVaChBJe+DornAeBjBurPDTo0gcCE1l2OyuZhwHNm+47+ehVAsNSH3d7q9nHgY0arLu46VSCg9Ke9/tsWMeBjVsr/DimlYKEEp81e6vZh4GMmiu7uOkUwoQSXrf7K9oHgY0aK3s46NQDBNHWL/z165qHQY2Zqnt5KJRDBFISbvw3KxrHQY0Y6fq5aNUCw9HV7zt267sHQU0YaPp66VWCw9HU7fr36toHgU1Xp7o7aVYCxBFUrXq4atsHQU0W5ro7KRXDBBGULLp4axqHgYzWJXl7alhHAU0VZPl7KZjHQYzVY/j7alqHgYzUp7n66tiHQYzTpTi7qpuHQU0SI7h8KdwHgMzQYzf8KdyHgIyPI/g8KdyHgIxOIvd8alyHgIyN4rj8KRyHgMyNIni8aNwHAQyM4fh8aNwHAU1L4Th8aRzHAU2LIPe8aRzHAU4K4Te8aJyHAY5KIPd8aJyHAU5J4Lc8aJ0HAY5JYHa8qN0HAc4JH/Z8qR1HQc4In7Y8qR1HQc4IH3X8qR1HQc4H3zW8qR1HQc4H3vV8qR1HQc4IHrU8qR1HQc4IHnT8qR1HQc4IHjS8qR1HQc4IXfR8qR1HQc4Inb');
          audioRef.current.volume = 0.3;
        }
        audioRef.current?.play().catch(() => {
          // Ignore audio play errors
        });
      }
    }
  }, [notifications]);

  const getMessage = () => {
    if (!currentNotification) return '';
    
    const { clientName, daysUntilDue } = currentNotification;
    
    if (daysUntilDue < 0) {
      return `O plano do cliente ${clientName} está vencido há ${Math.abs(daysUntilDue)} dia(s)!`;
    } else if (daysUntilDue === 0) {
      return `O plano do cliente ${clientName} vence hoje!`;
    } else if (daysUntilDue === 1) {
      return `O plano do cliente ${clientName} vence amanhã!`;
    } else {
      return `O plano do cliente ${clientName} vence em ${daysUntilDue} dias!`;
    }
  };

  return (
    <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>⚠️ Notificação de Vencimento</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            {getMessage()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={() => setShowDialog(false)}>
            Entendi
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
