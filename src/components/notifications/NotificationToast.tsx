import { useEffect, useRef, useState } from 'react';
import { useNotificationsQuery } from '@/hooks/useNotifications';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

export const NotificationToast = () => {
  const [showDialog, setShowDialog] = useState(false);
  const [currentNotification, setCurrentNotification] = useState<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shownInSessionRef = useRef(new Set<string>());

  const { data: notifications, isSuccess } = useNotificationsQuery();

  // DEBUG: Adicionado para vermos o que a query está retornando
  useEffect(() => {
    if (isSuccess) {
      console.log("Notificações encontradas:", notifications);
    }
  }, [notifications, isSuccess]);


  useEffect(() => {
    if (isSuccess && notifications && notifications.length > 0) {
      const firstUnshownNotification = notifications.find(n => 
        !shownInSessionRef.current.has(`${n.id}-${n.type}`)
      );

      if (firstUnshownNotification) {
        setCurrentNotification(firstUnshownNotification);
        setShowDialog(true);
        
        shownInSessionRef.current.add(`${firstUnshownNotification.id}-${firstUnshownNotification.type}`);

        if (!audioRef.current) {
          audioRef.current = new Audio('data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU2LjQwLjEwMQAAAAAAA//OEAAAAAAAAAAAAAAAAAAAAAAA//MUxAAAAAIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX//MUxAsAAANIAAAAAExBTUUAAAAPAAADTGF2YzUyLjY0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//MUxAsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MUxAsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV');
          audioRef.current.volume = 0.4;
        }
        audioRef.current?.play().catch(() => {});
      }
    }
  }, [notifications, isSuccess]);

  const getMessage = () => {
    if (!currentNotification) return '';
    return `${currentNotification.message} para o cliente ${currentNotification.client?.name}`;
  };

  return (
    <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>⚠️ Notificação de Vencimento</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{getMessage()}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={() => setShowDialog(false)}>Entendi</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};