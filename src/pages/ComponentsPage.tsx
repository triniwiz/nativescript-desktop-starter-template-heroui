import * as React from 'react';
import { useState } from 'react';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  Checkbox,
  CheckboxGroup,
  Chip,
  CloseButton,
  ComboBox,
  Description,
  Disclosure,
  Drawer,
  Dropdown,
  EmptyState,
  FieldError,
  Header,
  Input,
  InputGroup,
  InputOTP,
  Kbd,
  Label,
  Link,
  ListBox,
  Meter,
  Modal,
  NumberField,
  Pagination,
  Popover,
  ProgressBar,
  ProgressCircle,
  Radio,
  RadioGroup,
  SearchField,
  Select,
  Separator,
  Sheet,
  Skeleton,
  Slider,
  Spinner,
  Surface,
  Switch,
  Table,
  Tabs,
  Tag,
  TagGroup,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  toast,
  today,
  getLocalTimeZone,
  type DateValue,
  type Key,
  type SortDescriptor,
} from '@heroui/react';
import { ChartContainer, ChartLegend, LineChart, type ChartConfig } from '@/components/chart';

function Section({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card>
      <Card.Header>
        <Card.Title>{title}</Card.Title>
        {description && <Card.Description>{description}</Card.Description>}
      </Card.Header>
      <Card.Content className={className ?? 'gap-4'}>{children}</Card.Content>
    </Card>
  );
}

function Row({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-row flex-wrap items-center gap-2 ${className ?? ''}`}>{children}</div>;
}

/* ---------------------------------------------------------------------------------------------- */

function ButtonsCard() {
  const [liked, setLiked] = useState(false);
  const [align, setAlign] = useState<Set<Key>>(new Set(['left']));
  const [pending, setPending] = useState(false);
  return (
    <Section title="Button" description="Variants, sizes, groups and toggles.">
      <Row>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="tertiary">Tertiary</Button>
      </Row>
      <Row>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="danger-soft">Danger soft</Button>
      </Row>
      <Row>
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button isIconOnly variant="tertiary" aria-label="Add">
          <span className="text-center text-base text-default-foreground">+</span>
        </Button>
        <Button isDisabled>Disabled</Button>
      </Row>
      <Row>
        <Button
          isPending={pending}
          onPress={() => {
            setPending(true);
            setTimeout(() => setPending(false), 1500);
          }}
        >
          {pending ? 'Uploading' : 'Upload'}
        </Button>
        <ToggleButton isSelected={liked} onChange={setLiked}>
          {liked ? '♥ Liked' : '♡ Like'}
        </ToggleButton>
        <CloseButton onPress={() => toast('Closed')} />
      </Row>
      <ButtonGroup variant="tertiary">
        <Button>Day</Button>
        <Button>
          <ButtonGroup.Separator />
          Week
        </Button>
        <Button>
          <ButtonGroup.Separator />
          Month
        </Button>
      </ButtonGroup>
      <ToggleButtonGroup selectionMode="single" disallowEmptySelection selectedKeys={align} onSelectionChange={setAlign}>
        <ToggleButton id="left">Left</ToggleButton>
        <ToggleButton id="center">
          <ToggleButtonGroup.Separator />
          Center
        </ToggleButton>
        <ToggleButton id="right">
          <ToggleButtonGroup.Separator />
          Right
        </ToggleButton>
      </ToggleButtonGroup>
    </Section>
  );
}

function DisplayCard() {
  return (
    <Section title="Chip, Badge, Avatar, Kbd" description="Small pieces of status and identity.">
      <Row>
        <Chip>Default</Chip>
        <Chip color="accent">Accent</Chip>
        <Chip color="success">Success</Chip>
        <Chip color="warning">Warning</Chip>
        <Chip color="danger">Danger</Chip>
      </Row>
      <Row>
        <Chip variant="primary" color="accent">
          Primary
        </Chip>
        <Chip variant="soft" color="success">
          Soft
        </Chip>
        <Chip variant="tertiary">Tertiary</Chip>
        <Chip size="sm" variant="soft" color="warning">
          Small
        </Chip>
      </Row>
      <Row className="gap-4">
        <Badge.Anchor>
          <Avatar>
            <Avatar.Image src="https://i.pravatar.cc/150?u=a04258114e29026302d" alt="Jane" />
            <Avatar.Fallback>JD</Avatar.Fallback>
          </Avatar>
          <Badge color="success" size="sm" />
        </Badge.Anchor>
        <Badge.Anchor>
          <Avatar color="accent" variant="soft">
            <Avatar.Fallback>AB</Avatar.Fallback>
          </Avatar>
          <Badge color="danger">5</Badge>
        </Badge.Anchor>
        <Avatar size="sm" color="warning">
          <Avatar.Fallback>SM</Avatar.Fallback>
        </Avatar>
        <Avatar size="lg" color="success" variant="soft">
          <Avatar.Fallback>LG</Avatar.Fallback>
        </Avatar>
      </Row>
      <Row>
        <Kbd>
          <Kbd.Abbr keyValue="command" />
          <Kbd.Content>K</Kbd.Content>
        </Kbd>
        <Kbd>
          <Kbd.Abbr keyValue="shift" />
          <Kbd.Abbr keyValue="enter" />
        </Kbd>
        <Link href="https://heroui.com">
          HeroUI docs
          <Link.Icon />
        </Link>
      </Row>
    </Section>
  );
}

function FeedbackCard() {
  const [loading, setLoading] = useState(true);
  return (
    <Section title="Alert, Progress, Skeleton" description="Status messages and loading states.">
      <Surface variant="secondary" className="flex flex-col gap-2 rounded-3xl p-2">
        <Alert status="accent">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>New features available</Alert.Title>
            <Alert.Description>Check out our latest updates.</Alert.Description>
          </Alert.Content>
        </Alert>
        <Alert status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Payment received</Alert.Title>
          </Alert.Content>
        </Alert>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Unable to connect</Alert.Title>
            <Alert.Description>Check your connection and try again.</Alert.Description>
          </Alert.Content>
          <Button size="sm" variant="danger">
            Retry
          </Button>
        </Alert>
      </Surface>
      <ProgressBar value={60}>
        <Label>Uploading</Label>
        <ProgressBar.Output />
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      <ProgressBar isIndeterminate size="sm" aria-label="Loading">
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      <Meter value={82} color="warning">
        <Label>Storage</Label>
        <Meter.Output />
        <Meter.Track>
          <Meter.Fill />
        </Meter.Track>
      </Meter>
      <Row className="gap-4">
        <ProgressCircle value={70} aria-label="70%" />
        <ProgressCircle value={40} color="success" size="lg" aria-label="40%" />
        <ProgressCircle isIndeterminate aria-label="Loading" />
        <Spinner />
        <Spinner color="accent" size="sm" />
      </Row>
      <div className="flex flex-row items-center gap-3">
        {loading ? (
          <>
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-3/4 rounded-lg" />
              <Skeleton className="h-3 w-1/2 rounded-lg" />
            </div>
          </>
        ) : (
          <>
            <Avatar color="accent" variant="soft">
              <Avatar.Fallback>JD</Avatar.Fallback>
            </Avatar>
            <div className="flex flex-1 flex-col">
              <span className="text-sm font-medium text-foreground">Jane Doe</span>
              <span className="text-xs text-muted">Product designer</span>
            </div>
          </>
        )}
        <Button size="sm" variant="tertiary" onPress={() => setLoading(!loading)}>
          {loading ? 'Load' : 'Reset'}
        </Button>
      </div>
    </Section>
  );
}

function TextFieldsCard() {
  const [query, setQuery] = useState('');
  return (
    <Section title="Text fields" description="TextField, SearchField, NumberField and InputGroup.">
      <TextField isRequired validate={(v) => (v.length >= 3 ? null : 'At least 3 characters.')}>
        <Label>Username</Label>
        <Input placeholder="janedoe" />
        <Description>Shown on your public profile.</Description>
        <FieldError />
      </TextField>
      <SearchField value={query} onChange={setQuery} onSubmit={(v) => toast(`Searching for “${v}”`)}>
        <Label>Search</Label>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Search…" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <NumberField defaultValue={2} minValue={0} maxValue={10}>
        <Label>Guests</Label>
        <NumberField.Group>
          <NumberField.DecrementButton />
          <NumberField.Input />
          <NumberField.IncrementButton />
        </NumberField.Group>
      </NumberField>
      <TextField>
        <Label>Website</Label>
        <InputGroup>
          <InputGroup.Prefix>https://</InputGroup.Prefix>
          <InputGroup.Input placeholder="example.com" />
          <InputGroup.Suffix>.com</InputGroup.Suffix>
        </InputGroup>
      </TextField>
    </Section>
  );
}

function ControlsCard() {
  const [volume, setVolume] = useState<number | number[]>(40);
  const [toppings, setToppings] = useState<string[]>(['cheese']);
  return (
    <Section title="Selection controls" description="Checkbox, RadioGroup, Switch and Slider.">
      <Checkbox defaultSelected>
        <Checkbox.Content>
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          Accept terms and conditions
        </Checkbox.Content>
        <Description>You agree to our Terms of Service.</Description>
      </Checkbox>
      <CheckboxGroup value={toppings} onChange={setToppings}>
        <Label>Toppings</Label>
        <Checkbox value="cheese">Cheese</Checkbox>
        <Checkbox value="mushrooms">Mushrooms</Checkbox>
        <Checkbox value="olives">Olives</Checkbox>
      </CheckboxGroup>
      <RadioGroup defaultValue="standard" orientation="horizontal">
        <Label>Shipping</Label>
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
        <Radio value="overnight">Overnight</Radio>
      </RadioGroup>
      <Switch defaultSelected>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Switch.Content>
          <Label>Airplane mode</Label>
        </Switch.Content>
      </Switch>
      <Slider value={volume} onChange={setVolume}>
        <Label>Volume</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <Slider defaultValue={[0.2, 0.8]} formatOptions={{ style: 'percent' }} maxValue={1} step={0.01}>
        <Label>Range</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider.Track>
      </Slider>
    </Section>
  );
}

const fruits = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Grape', 'Mango', 'Orange', 'Peach', 'Pear', 'Strawberry'];

function CollectionsCard() {
  const [fruit, setFruit] = useState<Key | null>(null);
  const [tags, setTags] = useState(['News', 'Travel', 'Gaming', 'Shopping']);
  return (
    <Section title="Select, ComboBox, ListBox, TagGroup" description="Choosing from lists.">
      <Select placeholder="Pick a fruit" value={fruit} onChange={(v) => setFruit(v as Key | null)} fullWidth>
        <Label>Fruit</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {fruits.map((f) => (
              <ListBox.Item key={f} id={f} textValue={f}>
                {f}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      <ComboBox fullWidth>
        <Label>Favorite fruit</Label>
        <ComboBox.InputGroup>
          <Input placeholder="Type to filter" />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        <ComboBox.Popover>
          <ListBox renderEmptyState={() => 'No results.'}>
            {fruits.map((f) => (
              <ListBox.Item key={f} id={f} textValue={f}>
                {f}
              </ListBox.Item>
            ))}
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>
      <Surface variant="secondary" className="rounded-3xl">
        <ListBox selectionMode="multiple" defaultSelectedKeys={['new']} aria-label="Actions">
          <ListBox.Section>
            <Header>Files</Header>
            <ListBox.Item id="new" textValue="New file">
              <Label>New file</Label>
              <Description>Create a new file</Description>
              <ListBox.ItemIndicator />
            </ListBox.Item>
            <ListBox.Item id="copy" textValue="Copy link">
              <Label>Copy link</Label>
              <Description>Copy the file link</Description>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          </ListBox.Section>
          <Separator className="my-1" />
          <ListBox.Item id="delete" textValue="Delete file" variant="danger">
            <Label>Delete file</Label>
            <Description>Move to trash</Description>
          </ListBox.Item>
        </ListBox>
      </Surface>
      <TagGroup selectionMode="multiple" defaultSelectedKeys={['News']} onRemove={(keys) => setTags(tags.filter((t) => !keys.has(t)))}>
        <Label>Categories</Label>
        <TagGroup.List renderEmptyState={() => 'No categories.'}>
          {tags.map((t) => (
            <Tag key={t} id={t}>
              {t}
            </Tag>
          ))}
        </TagGroup.List>
      </TagGroup>
    </Section>
  );
}

function NavigationCard() {
  const [page, setPage] = useState(3);
  return (
    <Section title="Navigation" description="Tabs, Breadcrumbs, Pagination and Toolbar.">
      <Tabs defaultSelectedKey="photos">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Media">
            <Tabs.Tab id="photos">Photos</Tabs.Tab>
            <Tabs.Tab id="music">Music</Tabs.Tab>
            <Tabs.Tab id="videos">Videos</Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="photos">
          <span className="text-sm text-muted">Your photo library.</span>
        </Tabs.Panel>
        <Tabs.Panel id="music">
          <span className="text-sm text-muted">Your playlists.</span>
        </Tabs.Panel>
        <Tabs.Panel id="videos">
          <span className="text-sm text-muted">Your videos.</span>
        </Tabs.Panel>
      </Tabs>
      <Tabs variant="secondary">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Account">
            <Tabs.Tab id="overview">Overview</Tabs.Tab>
            <Tabs.Tab id="analytics">Analytics</Tabs.Tab>
            <Tabs.Tab id="reports">Reports</Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <Breadcrumbs onAction={(id) => toast(`Go to ${id}`)}>
        <Breadcrumbs.Item id="home">Home</Breadcrumbs.Item>
        <Breadcrumbs.Item id="products">Products</Breadcrumbs.Item>
        <Breadcrumbs.Item id="laptops">Laptops</Breadcrumbs.Item>
      </Breadcrumbs>
      <Pagination size="sm">
        <Pagination.Content>
          <Pagination.Item>
            <Pagination.Previous isDisabled={page === 1} onPress={() => setPage(page - 1)}>
              <Pagination.PreviousIcon />
            </Pagination.Previous>
          </Pagination.Item>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pagination.Item key={n}>
              <Pagination.Link isActive={n === page} onPress={() => setPage(n)}>
                {n}
              </Pagination.Link>
            </Pagination.Item>
          ))}
          <Pagination.Item>
            <Pagination.Ellipsis />
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Next isDisabled={page === 5} onPress={() => setPage(page + 1)}>
              <Pagination.NextIcon />
            </Pagination.Next>
          </Pagination.Item>
        </Pagination.Content>
      </Pagination>
      <Toolbar isAttached aria-label="Text formatting">
        <ToggleButton size="sm" variant="ghost" aria-label="Bold">
          <span className="text-center text-sm font-bold text-default-foreground">B</span>
        </ToggleButton>
        <ToggleButton size="sm" variant="ghost" aria-label="Italic">
          <span className="text-center text-sm text-default-foreground italic">I</span>
        </ToggleButton>
        <ToggleButton size="sm" variant="ghost" aria-label="Underline">
          <span className="text-center text-sm text-default-foreground underline">U</span>
        </ToggleButton>
      </Toolbar>
    </Section>
  );
}

function DisclosureCard() {
  return (
    <Section title="Accordion, Disclosure" description="Expandable sections.">
      <Accordion variant="surface" className="bg-surface-secondary">
        {[
          ['shipping', 'How long does shipping take?', 'Orders ship within 2 business days and arrive in 3–5.'],
          ['returns', 'What is the return policy?', 'Return anything within 30 days for a full refund.'],
          ['support', 'How do I contact support?', 'Email support@acme.com, any time.'],
        ].map(([id, q, a]) => (
          <Accordion.Item key={id} id={id}>
            <Accordion.Heading>
              <Accordion.Trigger>
                {q}
                <Accordion.Indicator />
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body>{a}</Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
      <Disclosure>
        <Disclosure.Heading>
          <Disclosure.Trigger>
            Show advanced options
            <Disclosure.Indicator />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body>Advanced options would go here: proxies, timeouts and retries.</Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </Section>
  );
}

function OverlaysCard() {
  return (
    <Section title="Modal, Drawer, Sheet" description="Dialogs over the page.">
      <Row>
        <Modal>
          <Button variant="secondary">Open modal</Button>
          <Modal.Backdrop>
            <Modal.Container>
              <Modal.Dialog>
                <Modal.CloseTrigger />
                <Modal.Header>
                  <Modal.Icon>
                    <span className="text-center text-base text-accent">★</span>
                  </Modal.Icon>
                  <Modal.Heading>Welcome to HeroUI</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  A beautiful, fast and modern React UI library, here running on NativeScript.
                </Modal.Body>
                <Modal.Footer>
                  <Button slot="close" variant="tertiary">
                    Cancel
                  </Button>
                  <Button slot="close">Continue</Button>
                </Modal.Footer>
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>
        <Modal>
          <Button variant="tertiary">Modal form</Button>
          <Modal.Backdrop variant="blur">
            <Modal.Container size="sm">
              <Modal.Dialog>
                {({ close }) => (
                  <>
                    <Modal.Header>
                      <Modal.Heading>Invite a teammate</Modal.Heading>
                    </Modal.Header>
                    <Modal.Body>
                      <TextField>
                        <Label>Email</Label>
                        <Input placeholder="name@acme.com" type="email" />
                      </TextField>
                    </Modal.Body>
                    <Modal.Footer>
                      <Button variant="tertiary" onPress={close}>
                        Cancel
                      </Button>
                      <Button
                        onPress={() => {
                          close();
                          toast.success('Invitation sent');
                        }}
                      >
                        Send invite
                      </Button>
                    </Modal.Footer>
                  </>
                )}
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>
      </Row>
      <Row>
        <Drawer>
          <Button variant="tertiary">Bottom drawer</Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog>
                <Drawer.Handle />
                <Drawer.Header>
                  <Drawer.Heading>Move goal</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body>Set your daily activity goal.</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" fullWidth>
                    Done
                  </Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <Drawer>
          <Button variant="tertiary">Right drawer</Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="right">
              <Drawer.Dialog>
                <Drawer.CloseTrigger />
                <Drawer.Header>
                  <Drawer.Heading>Filters</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body>
                  <Checkbox defaultSelected>In stock</Checkbox>
                  <Checkbox>On sale</Checkbox>
                  <Checkbox>Free shipping</Checkbox>
                </Drawer.Body>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <Sheet placement="bottom">
          <Button variant="tertiary">Sheet</Button>
          <Sheet.Backdrop>
            <Sheet.Content>
              <Sheet.Dialog>
                <Sheet.Handle />
                <Sheet.Header>
                  <Sheet.Heading>Share</Sheet.Heading>
                </Sheet.Header>
                <Sheet.Body>Send this page to someone.</Sheet.Body>
                <Sheet.Footer>
                  <Sheet.Close>
                    <Button variant="tertiary">Close</Button>
                  </Sheet.Close>
                </Sheet.Footer>
              </Sheet.Dialog>
            </Sheet.Content>
          </Sheet.Backdrop>
        </Sheet>
      </Row>
    </Section>
  );
}

function FloatingCard() {
  const [sort, setSort] = useState<Set<Key>>(new Set(['newest']));
  return (
    <Section title="Popover, Tooltip, Dropdown" description="Panels placed against what opened them.">
      <Row>
        <Popover>
          <Popover.Trigger>
            <Button variant="tertiary">Popover</Button>
          </Popover.Trigger>
          <Popover.Content className="w-64">
            <Popover.Dialog>
              <Popover.Heading>Dimensions</Popover.Heading>
              <TextField>
                <Label>Width</Label>
                <Input defaultValue="100%" />
              </TextField>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>
        <Tooltip delay={300}>
          <Tooltip.Trigger>
            <Button variant="tertiary">Tooltip</Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Hover, or long-press on touch</Tooltip.Content>
        </Tooltip>
        <Dropdown>
          <Dropdown.Trigger>
            <Button variant="tertiary">Menu ▾</Button>
          </Dropdown.Trigger>
          <Dropdown.Popover>
            <Dropdown.Menu onAction={(key) => toast(`Selected: ${key}`)}>
              <Dropdown.Section>
                <Header>Actions</Header>
                <Dropdown.Item id="new" textValue="New file">
                  <Label>New file</Label>
                  <Kbd className="ml-auto" variant="light">
                    <Kbd.Abbr keyValue="command" />
                    <Kbd.Content>N</Kbd.Content>
                  </Kbd>
                </Dropdown.Item>
                <Dropdown.Item id="copy" textValue="Copy link">
                  <Label>Copy link</Label>
                </Dropdown.Item>
              </Dropdown.Section>
              <Separator />
              <Dropdown.Section selectionMode="single" selectedKeys={sort} onSelectionChange={setSort}>
                <Header>Sort by</Header>
                <Dropdown.Item id="newest" textValue="Newest">
                  <Dropdown.ItemIndicator />
                  <Label>Newest</Label>
                </Dropdown.Item>
                <Dropdown.Item id="oldest" textValue="Oldest">
                  <Dropdown.ItemIndicator />
                  <Label>Oldest</Label>
                </Dropdown.Item>
              </Dropdown.Section>
              <Separator />
              <Dropdown.SubmenuTrigger>
                <Dropdown.Item id="share" textValue="Share">
                  <Label>Share</Label>
                </Dropdown.Item>
                <Dropdown.Popover>
                  <Dropdown.Menu onAction={(key) => toast(`Shared via ${key}`)}>
                    <Dropdown.Item id="email" textValue="Email">
                      <Label>Email</Label>
                    </Dropdown.Item>
                    <Dropdown.Item id="messages" textValue="Messages">
                      <Label>Messages</Label>
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown.Popover>
              </Dropdown.SubmenuTrigger>
              <Dropdown.Item id="delete" textValue="Delete" variant="danger">
                <Label>Delete file</Label>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </Row>
    </Section>
  );
}

function ToastCard() {
  return (
    <Section title="Toast" description="Notifications from anywhere: toast(), toast.success(), toast.promise().">
      <Row>
        <Button variant="tertiary" onPress={() => toast('Event has been created', { description: 'Sunday, December 3 at 9:00 AM' })}>
          Default
        </Button>
        <Button variant="tertiary" onPress={() => toast.success('File saved')}>
          Success
        </Button>
        <Button variant="tertiary" onPress={() => toast.warning('Storage almost full')}>
          Warning
        </Button>
        <Button variant="tertiary" onPress={() => toast.danger('Something went wrong')}>
          Danger
        </Button>
      </Row>
      <Row>
        <Button
          variant="tertiary"
          onPress={() => {
            const id = toast('Message archived', {
              actionProps: { children: 'Undo', onPress: () => toast.close(id) },
            });
          }}
        >
          With action
        </Button>
        <Button
          variant="tertiary"
          onPress={() =>
            toast.promise(new Promise<{ name: string }>((resolve) => setTimeout(() => resolve({ name: 'report.pdf' }), 2000)), {
              loading: 'Uploading file…',
              success: (data) => `${data.name} uploaded`,
              error: 'Upload failed',
            })
          }
        >
          Promise
        </Button>
      </Row>
    </Section>
  );
}

function DateCard() {
  const [date, setDate] = useState<DateValue | null>(today(getLocalTimeZone()));
  const [code, setCode] = useState('');
  return (
    <Section title="Calendar, InputOTP" className="items-center gap-5">
      <Calendar aria-label="Event date" value={date} onChange={setDate} isDateUnavailable={(d) => d.dayOfWeek === 0}>
        <Calendar.Header>
          <Calendar.Heading />
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>{(d) => <Calendar.Cell date={d} />}</Calendar.GridBody>
        </Calendar.Grid>
      </Calendar>
      <span className="text-xs text-muted">{date ? `Selected ${date.toString()}` : 'No date selected'}</span>
      <InputOTP maxLength={6} value={code} onChange={setCode} onComplete={(v) => toast.success(`Code ${v} entered`)}>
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
    </Section>
  );
}

const people = [
  { id: 1, name: 'Kate Moore', role: 'CEO', status: 'Active' },
  { id: 2, name: 'John Smith', role: 'CTO', status: 'Active' },
  { id: 3, name: 'Sara Johnson', role: 'Designer', status: 'Away' },
  { id: 4, name: 'Michael Brown', role: 'Engineer', status: 'Offline' },
];

const presence = { Active: 'success', Away: 'warning', Offline: 'default' } as const;

function TableCard() {
  const [sort, setSort] = useState<SortDescriptor>({ column: 'name', direction: 'ascending' });
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const rows = [...people].sort((a, b) => {
    const k = sort.column as 'name' | 'role';
    const c = a[k].localeCompare(b[k]);
    return sort.direction === 'ascending' ? c : -c;
  });
  return (
    <Section title="Table" description={`Tap a header to sort, a row to select. ${selected.size} selected.`}>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Team" sortDescriptor={sort} onSortChange={setSort} selectionMode="multiple" selectedKeys={selected} onSelectionChange={setSelected}>
            <Table.Header>
              <Table.Column id="name" allowsSorting isRowHeader className="flex-[2]">
                {({ sortDirection }) => <Table.SortableColumnHeader sortDirection={sortDirection}>Name</Table.SortableColumnHeader>}
              </Table.Column>
              <Table.Column id="role" allowsSorting>
                {({ sortDirection }) => <Table.SortableColumnHeader sortDirection={sortDirection}>Role</Table.SortableColumnHeader>}
              </Table.Column>
              <Table.Column>Status</Table.Column>
            </Table.Header>
            <Table.Body>
              {rows.map((p) => (
                <Table.Row key={p.id} id={p.id}>
                  <Table.Cell className="flex-[2]">{p.name}</Table.Cell>
                  <Table.Cell>{p.role}</Table.Cell>
                  <Table.Cell className="items-start">
                    <Chip size="sm" variant="soft" color={presence[p.status as keyof typeof presence]}>
                      {p.status}
                    </Chip>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <EmptyState className="rounded-3xl bg-surface-secondary">
        <span className="text-center text-sm font-medium text-foreground">No projects yet</span>
        <span className="text-center text-xs text-muted">Create one to get started.</span>
        <Button size="sm" onPress={() => toast('Project created')}>
          New project
        </Button>
      </EmptyState>
    </Section>
  );
}

const usage = [
  { day: 'Mon', api: 120, web: 82 },
  { day: 'Tue', api: 164, web: 96 },
  { day: 'Wed', api: 148, web: 131 },
  { day: 'Thu', api: 201, web: 118 },
  { day: 'Fri', api: 187, web: 152 },
  { day: 'Sat', api: 96, web: 74 },
  { day: 'Sun', api: 88, web: 61 },
];

const usageConfig = {
  api: { label: 'API', color: 'var(--chart-1)' },
  web: { label: 'Web', color: 'var(--chart-2)' },
} satisfies ChartConfig;

function ChartsCard() {
  return (
    <Section title="Chart" description="Requests per day. Tap or drag across it." className="gap-1">
      <ChartContainer config={usageConfig} className="h-48">
        <LineChart data={usage} xKey="day" />
      </ChartContainer>
      <ChartLegend config={usageConfig} />
    </Section>
  );
}

/** Every component, one card per family. */
export function ComponentsPage() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(320,1fr))] gap-4">
      <ButtonsCard />
      <DisplayCard />
      <FeedbackCard />
      <TextFieldsCard />
      <ControlsCard />
      <CollectionsCard />
      <NavigationCard />
      <DisclosureCard />
      <OverlaysCard />
      <FloatingCard />
      <ToastCard />
      <DateCard />
      <TableCard />
      <ChartsCard />
    </div>
  );
}

