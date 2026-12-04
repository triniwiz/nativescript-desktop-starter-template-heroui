import { useState } from 'react';
import {
  AlertDialog,
  Button,
  Calendar,
  Card,
  ComboBox,
  DateField,
  DatePicker,
  Description,
  FieldError,
  Form,
  Input,
  Label,
  ListBox,
  Radio,
  RadioGroup,
  Select,
  Separator,
  Switch,
  TextArea,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  getLocalTimeZone,
  toast,
  today,
  type DateValue,
  type Key,
} from '@heroui/react';
import { useTheme } from '@/lib/theme';

const languages = ['English', 'French', 'German', 'Spanish', 'Portuguese', 'Russian', 'Japanese', 'Korean', 'Chinese'];
const timezones = [
  { id: 'pst', name: 'Pacific Time (PT)' },
  { id: 'est', name: 'Eastern Time (ET)' },
  { id: 'gmt', name: 'Greenwich Mean Time (GMT)' },
  { id: 'cet', name: 'Central European Time (CET)' },
  { id: 'jst', name: 'Japan Standard Time (JST)' },
];

function Profile() {
  const [name, setName] = useState('Jane Doe');
  const [email, setEmail] = useState('jane@example.com');
  const [birthday, setBirthday] = useState<DateValue | null>(null);
  const [language, setLanguage] = useState<Key | null>('English');
  return (
    <Card>
      <Card.Header>
        <Card.Title>Profile</Card.Title>
        <Card.Description>How others see you on the site.</Card.Description>
      </Card.Header>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          toast.success('Profile saved', { description: `${name} <${email}>` });
        }}
      >
        <TextField isRequired value={name} onChange={setName} validate={(v) => (v.trim() ? null : 'Enter your name.')}>
          <Label>Name</Label>
          <Input placeholder="Your name" />
          <FieldError />
        </TextField>
        <TextField
          isRequired
          value={email}
          onChange={setEmail}
          validate={(v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Enter a valid email address.')}
        >
          <Label>Email</Label>
          <Input placeholder="you@example.com" type="email" />
          <Description>We'll never share your email.</Description>
          <FieldError />
        </TextField>
        <TextField>
          <Label>Bio</Label>
          <TextArea placeholder="Tell us a little about yourself" />
        </TextField>
        <div className="flex flex-row flex-wrap gap-4">
          <DatePicker value={birthday} onChange={setBirthday}>
            <Label>Birthday</Label>
            <DateField.Group>
              <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
              <DateField.Suffix>
                <DatePicker.Trigger>
                  <DatePicker.TriggerIndicator />
                </DatePicker.Trigger>
              </DateField.Suffix>
            </DateField.Group>
            <DatePicker.Popover>
              <Calendar aria-label="Birthday" maxValue={today(getLocalTimeZone())} />
            </DatePicker.Popover>
          </DatePicker>
          <ComboBox selectedKey={language} onSelectionChange={setLanguage}>
            <Label>Language</Label>
            <ComboBox.InputGroup>
              <Input placeholder="Search languages" />
              <ComboBox.Trigger />
            </ComboBox.InputGroup>
            <ComboBox.Popover>
              <ListBox renderEmptyState={() => 'No languages found.'}>
                {languages.map((l) => (
                  <ListBox.Item key={l} id={l} textValue={l}>
                    {l}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </ComboBox.Popover>
          </ComboBox>
        </div>
        <div className="flex flex-row gap-2">
          <Button type="submit">Save changes</Button>
          <Button type="reset" variant="tertiary" onPress={() => toast('Changes discarded')}>
            Cancel
          </Button>
        </div>
      </Form>
    </Card>
  );
}

function Preferences() {
  const { appearance, setAppearance } = useTheme();
  const [timezone, setTimezone] = useState<Key | null>('gmt');
  const [density, setDensity] = useState<Set<Key>>(new Set(['comfortable']));
  return (
    <Card>
      <Card.Header>
        <Card.Title>Preferences</Card.Title>
        <Card.Description>Appearance and regional settings.</Card.Description>
      </Card.Header>
      <Card.Content className="gap-5">
        <RadioGroup value={appearance} onChange={(v) => setAppearance(v as 'light' | 'dark')}>
          <Label>Theme</Label>
          <Radio value="light">
            <Radio.Content>
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              Light
            </Radio.Content>
            <Description>Dark text on light surfaces.</Description>
          </Radio>
          <Radio value="dark">
            <Radio.Content>
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              Dark
            </Radio.Content>
            <Description>Light text on dark surfaces.</Description>
          </Radio>
        </RadioGroup>
        <Separator />
        <Select value={timezone} onChange={(v) => setTimezone(v as Key | null)} placeholder="Select a timezone" className="w-72">
          <Label>Timezone</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {timezones.map((tz) => (
                <ListBox.Item key={tz.id} id={tz.id} textValue={tz.name}>
                  {tz.name}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        <div className="flex flex-col gap-2">
          <Label>Density</Label>
          <ToggleButtonGroup selectionMode="single" disallowEmptySelection selectedKeys={density} onSelectionChange={setDensity}>
            <ToggleButton id="compact">Compact</ToggleButton>
            <ToggleButton id="comfortable">
              <ToggleButtonGroup.Separator />
              Comfortable
            </ToggleButton>
            <ToggleButton id="spacious">
              <ToggleButtonGroup.Separator />
              Spacious
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
      </Card.Content>
    </Card>
  );
}

const notifications = [
  { id: 'email', label: 'Email', description: 'Receive a summary of activity by email.', on: true },
  { id: 'push', label: 'Push', description: 'Get notified on this device.', on: false },
  { id: 'marketing', label: 'Marketing', description: 'News about products and features.', on: false },
];

function Notifications() {
  return (
    <Card>
      <Card.Header>
        <Card.Title>Notifications</Card.Title>
        <Card.Description>Choose what we send you.</Card.Description>
      </Card.Header>
      <Card.Content className="gap-4">
        {notifications.map((n) => (
          <Switch key={n.id} defaultSelected={n.on} onChange={(on) => toast(`${n.label} notifications ${on ? 'on' : 'off'}`)} className="justify-between">
            <Switch.Content>
              <Label>{n.label}</Label>
              <Description>{n.description}</Description>
            </Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
          </Switch>
        ))}
      </Card.Content>
    </Card>
  );
}

function DangerZone() {
  return (
    <Card>
      <Card.Header>
        <Card.Title>Delete account</Card.Title>
        <Card.Description>Permanently remove your account and all of its data.</Card.Description>
      </Card.Header>
      <Card.Footer>
        <AlertDialog>
          <Button variant="danger">Delete account</Button>
          <AlertDialog.Backdrop>
            <AlertDialog.Container>
              <AlertDialog.Dialog>
                <AlertDialog.CloseTrigger />
                <AlertDialog.Header>
                  <AlertDialog.Icon status="danger" />
                  <AlertDialog.Heading>Delete your account?</AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>
                  This permanently deletes your account, your projects and your billing history. This can't be undone.
                </AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close" variant="tertiary">
                    Cancel
                  </Button>
                  <Button slot="close" variant="danger" onPress={() => toast.danger('Account deleted')}>
                    Delete account
                  </Button>
                </AlertDialog.Footer>
              </AlertDialog.Dialog>
            </AlertDialog.Container>
          </AlertDialog.Backdrop>
        </AlertDialog>
      </Card.Footer>
    </Card>
  );
}

export function SettingsPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted">Manage your account settings and preferences.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(340,1fr))] gap-4">
        <div className="flex flex-col gap-4">
          <Profile />
        </div>
        <div className="flex flex-col gap-4">
          <Preferences />
          <Notifications />
          <DangerZone />
        </div>
      </div>
    </>
  );
}
