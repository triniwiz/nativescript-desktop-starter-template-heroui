import { useState } from 'react';
import { Utils } from '@nativescript/core';
import { Button, Card, Checkbox, Description, Form, Input, InputOTP, Label, Link, Separator, TextField, toast } from '@heroui/react';
import { goBack } from '@/navigation';

function SignIn({ onContinue }: { onContinue: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const valid = /^\S+@\S+\.\S+$/.test(email) && password.length > 0;
  return (
    <Card className="gap-5 p-6">
      <Card.Header className="items-center gap-1">
        <Card.Title className="text-xl font-semibold">Welcome back</Card.Title>
        <Card.Description>Sign in to your Acme Inc account</Card.Description>
      </Card.Header>
      <div className="flex flex-col gap-2">
        <Button variant="tertiary" fullWidth onPress={() => toast('Continue with Apple')}>
          Continue with Apple
        </Button>
        <Button variant="tertiary" fullWidth onPress={() => toast('Continue with Google')}>
          Continue with Google
        </Button>
      </div>
      <div className="flex flex-row items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted">or</span>
        <Separator className="flex-1" />
      </div>
      <Form onSubmit={() => valid && onContinue(email)}>
        <TextField isRequired value={email} onChange={setEmail}>
          <Label>Email</Label>
          <Input type="email" placeholder="m@example.com" />
        </TextField>
        <TextField isRequired value={password} onChange={setPassword}>
          <div className="flex flex-row items-center justify-between">
            <Label>Password</Label>
            <Link onPress={() => toast('Password reset link sent')} className="text-sm">
              Forgot password?
            </Link>
          </div>
          <Input type="password" placeholder="••••••••" />
        </TextField>
        <Checkbox defaultSelected>Remember me</Checkbox>
        <Button type="submit" fullWidth isDisabled={!valid}>
          Sign in
        </Button>
      </Form>
      <Description className="text-center">Don't have an account? Sign up</Description>
    </Card>
  );
}

function Verify({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const verify = () => {
    Utils.dismissKeyboard();
    setPending(true);
    setTimeout(() => {
      toast.success('Signed in', { description: email });
      goBack();
    }, 600);
  };
  return (
    <Card className="gap-6 p-6">
      <Card.Header className="items-center gap-1">
        <Card.Title className="text-xl font-semibold">Enter verification code</Card.Title>
        <Card.Description className="text-center">{`We sent a 6-digit code to ${email}.`}</Card.Description>
      </Card.Header>
      <Card.Content className="items-center gap-6">
        <InputOTP maxLength={6} value={code} onChange={setCode} onComplete={verify} autoFocus>
          <InputOTP.Group>
            <InputOTP.Slot index={0} />
            <InputOTP.Slot index={1} />
            <InputOTP.Slot index={2} />
          </InputOTP.Group>
          <InputOTP.Separator />
          <InputOTP.Group>
            <InputOTP.Slot index={3} />
            <InputOTP.Slot index={4} />
            <InputOTP.Slot index={5} />
          </InputOTP.Group>
        </InputOTP>
        <div className="flex w-full flex-col gap-2">
          <Button fullWidth isDisabled={code.length < 6} isPending={pending} onPress={verify}>
            {pending ? 'Verifying…' : 'Verify'}
          </Button>
          <Button variant="ghost" fullWidth onPress={onBack}>
            Use a different email
          </Button>
        </div>
      </Card.Content>
    </Card>
  );
}

/** A sign-in screen with an OTP step. Opened with navigate(LoginPage). */
export function LoginPage() {
  const [email, setEmail] = useState<string | null>(null);
  return (
    <scroll className="min-h-0 flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 pt-12 pb-10">
        <div className="flex flex-row items-center justify-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-xl bg-accent">
            <span className="text-sm font-bold text-accent-foreground">A</span>
          </div>
          <span className="text-base font-medium text-foreground">Acme Inc.</span>
        </div>
        {email ? <Verify email={email} onBack={() => setEmail(null)} /> : <SignIn onContinue={setEmail} />}
      </div>
    </scroll>
  );
}
