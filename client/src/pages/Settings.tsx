import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Plus, Settings as SettingsIcon, Users, Edit, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';

interface User {
  id: string;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
}

export default function Settings() {
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const { register, handleSubmit, reset, setValue } = useForm();

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  const createUserMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/auth/register', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      toast({ title: 'تم إضافة المستخدم بنجاح' });
      setIsUserDialogOpen(false);
      reset();
    },
    onError: (error: any) => {
      toast({ 
        title: 'حدث خطأ', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiRequest(`/api/users/${id}`, 'PATCH', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      toast({ title: 'تم تحديث المستخدم بنجاح' });
      setIsUserDialogOpen(false);
      setEditingUser(null);
      reset();
    },
    onError: (error: any) => {
      toast({ 
        title: 'حدث خطأ', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  const onSubmitUser = (data: any) => {
    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser.id, data });
    } else {
      createUserMutation.mutate(data);
    }
  };

  const openUserDialog = (user?: User) => {
    if (user) {
      setEditingUser(user);
      reset({
        username: user.username,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      });
      setValue('role', user.role);
    } else {
      setEditingUser(null);
      reset({
        username: '',
        name: '',
        password: '',
        role: 'viewer',
        isActive: true,
      });
    }
    setIsUserDialogOpen(true);
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">الإعدادات</h1>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            لا تملك صلاحية الوصول إلى هذه الصفحة
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">الإعدادات</h1>
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-muted rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-2">الإعدادات</h1>
        <p className="text-muted-foreground">إدارة إعدادات النظام</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Users className="h-5 w-5" />
              </div>
              <CardTitle>إدارة المستخدمين</CardTitle>
            </div>
            <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => openUserDialog()} data-testid="button-add-user">
                  <Plus className="h-4 w-4 me-2" />
                  إضافة مستخدم
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmitUser)} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">اسم المستخدم</label>
                    <Input
                      {...register('username', { required: true })}
                      placeholder="username"
                      disabled={!!editingUser}
                      data-testid="input-username"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">الاسم</label>
                    <Input
                      {...register('name', { required: true })}
                      placeholder="الاسم الكامل"
                      data-testid="input-name"
                    />
                  </div>
                  {!editingUser && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">كلمة المرور</label>
                      <Input
                        type="password"
                        {...register('password', { required: !editingUser })}
                        placeholder="••••••"
                        data-testid="input-password"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">الدور</label>
                    <Select onValueChange={(value) => setValue('role', value)} defaultValue="viewer">
                      <SelectTrigger data-testid="select-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">مدير (Admin)</SelectItem>
                        <SelectItem value="accountant">محاسب (Accountant)</SelectItem>
                        <SelectItem value="viewer">مشاهد (Viewer)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1" data-testid="button-submit-user">
                      {editingUser ? 'تحديث' : 'إضافة'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsUserDialogOpen(false)}
                      data-testid="button-cancel"
                    >
                      إلغاء
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {users?.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 rounded-lg border"
                data-testid={`card-user-${user.id}`}
              >
                <div className="flex-1 text-right">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium">{user.name}</h3>
                    {!user.isActive && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        معطل
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">@{user.username}</p>
                  <div className="flex gap-2 mt-2">
                    <span className="text-xs px-2 py-1 rounded-md bg-primary/10 text-primary">
                      {user.role === 'admin' ? 'مدير' : user.role === 'accountant' ? 'محاسب' : 'مشاهد'}
                    </span>
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => openUserDialog(user)}
                  data-testid={`button-edit-user-${user.id}`}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {(!users || users.length === 0) && (
              <div className="text-center text-muted-foreground py-8">
                لا يوجد مستخدمون
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <SettingsIcon className="h-5 w-5" />
            </div>
            <CardTitle>إعدادات النظام</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            إعدادات النظام الإضافية قريباً
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
