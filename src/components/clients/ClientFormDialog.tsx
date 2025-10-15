import { useEffect, useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Client } from '@/pages/Clients';
import { ServerSelect } from './ServerSelect';
import { PlanSelect } from './PlanSelect';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  whatsapp: z.string().min(1, 'WhatsApp é obrigatório').max(11, 'WhatsApp deve ter no máximo 11 caracteres'),
  server_id: z.string().nullable(),
  points: z.coerce.number().min(0, 'Pontos deve ser maior ou igual a 0'),
  status: z.enum(['active', 'inactive', 'blocked']),
  plan_type: z.string().nullable(),
  plan_due_date: z.string().nullable(),
  plan_value: z.coerce.number().nullable(),
  app_name: z.string().nullable(),
  app_mac: z.string().nullable(),
  app_key: z.string().nullable(),
  notes: z.string().nullable(),
});

type FormValues = z.infer<typeof formSchema>;

type ClientFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  onSuccess: () => void;
};

export const ClientFormDialog = ({
  open,
  onOpenChange,
  client,
  onSuccess,
}: ClientFormDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [dueDate, setDueDate] = useState<Date | undefined>();
  const [serverCreditValue, setServerCreditValue] = useState<number>(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsapp: '',
      server_id: null,
      points: 0,
      status: 'active',
      plan_type: null,
      plan_due_date: null,
      plan_value: null,
      app_name: null,
      app_mac: null,
      app_key: null,
      notes: null,
    },
  });

  useEffect(() => {
    if (client) {
      form.reset({
        name: client.name,
        whatsapp: client.whatsapp,
        server_id: client.server_id,
        points: client.points,
        status: client.status,
        plan_type: client.plan_type,
        plan_due_date: client.plan_due_date,
        plan_value: client.plan_value,
        app_name: client.app_name,
        app_mac: client.app_mac,
        app_key: client.app_key,
        notes: client.notes,
      });
      if (client.plan_due_date) {
        setDueDate(new Date(client.plan_due_date));
      }
    } else {
      form.reset({
        name: '',
        whatsapp: '',
        server_id: null,
        points: 0,
        status: 'active',
        plan_type: null,
        plan_due_date: null,
        plan_value: null,
        app_name: null,
        app_mac: null,
        app_key: null,
        notes: null,
      });
      setDueDate(undefined);
    }
  }, [client, form]);

  const onSubmit = async (values: FormValues) => {
    try {
      setIsLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Calculate total plan value (plan_value * points)
      const totalPlanValue = values.plan_value && values.points 
        ? values.plan_value * values.points 
        : values.plan_value;

      const clientData = {
        name: values.name,
        whatsapp: values.whatsapp,
        server_id: values.server_id,
        points: values.points,
        status: values.status,
        plan_type: values.plan_type,
        plan_value: totalPlanValue,
        app_name: values.app_name,
        app_mac: values.app_mac,
        app_key: values.app_key,
        notes: values.notes,
        user_id: user.id,
        plan_due_date: dueDate ? format(dueDate, 'yyyy-MM-dd') : null,
      };

      if (client) {
        const { error } = await supabase
          .from('clients')
          .update(clientData)
          .eq('id', client.id);

        if (error) throw error;

        toast({
          title: 'Cliente atualizado',
          description: 'Cliente atualizado com sucesso',
        });
      } else {
        const { error } = await supabase
          .from('clients')
          .insert([clientData]);

        if (error) throw error;

        toast({
          title: 'Cliente criado',
          description: 'Cliente criado com sucesso',
        });
      }

      onSuccess();
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar cliente',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {client ? 'Editar Cliente' : 'Novo Cliente'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic">Básico</TabsTrigger>
                <TabsTrigger value="plan">Plano</TabsTrigger>
                <TabsTrigger value="app">App</TabsTrigger>
                <TabsTrigger value="notes">Observações</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4 mt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome do cliente" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="whatsapp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>WhatsApp</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="51983339080" 
                          {...field}
                          maxLength={11}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, '').slice(0, 11);
                            field.onChange(value);
                          }}
                          value={field.value ? field.value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3') : ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="server_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Servidor</FormLabel>
                      <ServerSelect
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value);
                          // Fetch server credit value when server changes
                          if (value) {
                            supabase
                              .from('servers')
                              .select('credit_value')
                              .eq('id', value)
                              .single()
                              .then(({ data }) => {
                                if (data) setServerCreditValue(Number(data.credit_value));
                              });
                          }
                        }}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pontos</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="plan_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Plano</FormLabel>
                      <PlanSelect
                        value={field.value}
                        onValueChange={field.onChange}
                        onPlanValueChange={(value) => form.setValue('plan_value', value)}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormItem>
                  <FormLabel>Data de Vencimento</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full justify-start text-left font-normal',
                            !dueDate && 'text-muted-foreground'
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dueDate ? format(dueDate, 'dd/MM/yyyy') : 'Selecione a data'}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={dueDate}
                        onSelect={setDueDate}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </FormItem>

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Ativo</SelectItem>
                          <SelectItem value="inactive">Inativo</SelectItem>
                          <SelectItem value="blocked">Bloqueado</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              <TabsContent value="plan" className="space-y-4 mt-4">
                {form.watch('plan_value') && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground mb-2">Resumo do Plano:</p>
                    <div className="space-y-1">
                      <p className="text-sm">
                        Valor unitário:{' '}
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(Number(form.watch('plan_value')) / (form.watch('points') || 1))}
                      </p>
                      {form.watch('points') > 1 && (
                        <>
                          <p className="text-sm">Pontos: {form.watch('points')}</p>
                          <p className="text-sm font-bold">
                            Total do Plano:{' '}
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(Number(form.watch('plan_value')))}
                          </p>
                          <p className="text-sm text-amber-600">
                            Despesa com créditos:{' '}
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(serverCreditValue * form.watch('points'))}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="app" className="space-y-4 mt-4">
                <FormField
                  control={form.control}
                  name="app_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome do App</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome do aplicativo" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="app_mac"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>MAC Address</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="000000000000" 
                          {...field} 
                          value={field.value || ''}
                          maxLength={12}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^A-Fa-f0-9]/g, '').slice(0, 12);
                            const formatted = value.replace(/(.{2})/g, '$1:').slice(0, -1);
                            field.onChange(value);
                          }}
                          onBlur={(e) => {
                            if (field.value && field.value.length === 12) {
                              const formatted = field.value.replace(/(.{2})/g, '$1:').slice(0, -1);
                              e.target.value = formatted;
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="app_key"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Key</FormLabel>
                      <FormControl>
                        <Input placeholder="Chave do aplicativo" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              <TabsContent value="notes" className="space-y-4 mt-4">
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Anotações sobre o cliente..."
                          className="min-h-[200px]"
                          {...field}
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
