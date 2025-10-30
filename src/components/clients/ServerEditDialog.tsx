import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';

const formSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  credit_value: z.coerce.number().min(0, 'Valor deve ser maior ou igual a 0'),
  color: z.string().min(1, 'Cor é obrigatória'),
});

type FormValues = z.infer<typeof formSchema>;

type Server = {
  id: string;
  name: string;
  credit_value: number;
  color: string;
};

type ServerEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  server: Server | null;
  onSuccess: () => void;
};

export const ServerEditDialog = ({
  open,
  onOpenChange,
  server,
  onSuccess,
}: ServerEditDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      credit_value: 0,
      color: '#000000',
    },
  });

  useEffect(() => {
    if (server) {
      form.reset({
        name: server.name,
        credit_value: server.credit_value,
        color: server.color,
      });
    }
  }, [server, form]);

  const onSubmit = async (values: FormValues) => {
    if (!server) return;

    try {
      setIsLoading(true);

      const { error } = await supabase
        .from('servers')
        .update({
          name: values.name,
          credit_value: values.credit_value,
          color: values.color,
        })
        .eq('id', server.id);

      if (error) throw error;

      toast({
        title: 'Servidor atualizado',
        description: 'Servidor atualizado com sucesso',
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: 'Erro ao atualizar servidor',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Servidor</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome do servidor" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="credit_value"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Valor do Crédito</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cor</FormLabel>
                  <FormControl>
                    <Input type="color" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={form.handleSubmit(onSubmit)}
                disabled={isLoading}
              >
                Salvar
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};