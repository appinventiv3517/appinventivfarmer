import type { ReactNode } from 'react';
import { ArrowRight, BadgeCheck, CalendarDays, ClipboardList, Info, MapPin, Phone, Plus, Send, ShieldCheck, Trash2, TriangleAlert, UserRound } from 'lucide-react';
import { LanguageIcon } from '../../ui/LanguageIcon';
import { apiError } from '@/services/api';
import { TextArea, TextField } from '@/d3/ui/Field';
import { Chip, Counter, SectionTabs, Switch, Toggle } from '@/d3/ui/Controls';
import { SearchBox } from '@/d3/ui/SearchBox';
import { BackButton } from '@/d3/ui/BackButton';
import { PasswordField, UserIdField } from '@/d3/screens/onboarding/fields';
import { Button, IconButton } from '../../ui/Button';
import { EmptyState, ErrorState, Note, Row, RowGroup, SectionHead, Skel, SkelList, StatusTag } from '../../ui/Blocks';
import { Bar, Facts, Ring } from '../../ui/Kit';
import { FilterButton, FilterChip } from '../../ui/Filters';
import { PickField, MultiPickField, ComputedField } from '../../ui/PickField';
import { DateField } from '../../ui/DateField';
import { PhoneField } from '../../ui/PhoneField';
import { SuccessMark } from '../../ui/SuccessMark';
import { PartnerLogo } from '../../ui/PartnerLogo';

/**
 * Figma kit (development builds only). Every Kisani Partner component in its
 * variants; each specimen is tagged `data-figma-component="Set/Prop=Value, …"`
 * for scripts/figma/capture-didi.cjs, which turns them into Figma components.
 * Composed cards (farmer, booking, task, land …) are taken from real screens.
 */
const noop = () => undefined;
const W = 353;

function C({ name, width, children }: { name: string; width?: number; children: ReactNode }) {
  return (
    <div data-figma-component={name} style={{ width, display: width ? 'block' : 'inline-flex', alignSelf: 'flex-start' }}>
      {children}
    </div>
  );
}

function Group({ title, children, row }: { title: string; children: ReactNode; row?: boolean }) {
  return (
    <section data-figma-group={title} style={{ display: 'flex', flexDirection: row ? 'row' : 'column', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start', padding: '20px 0', borderTop: '1px solid var(--fj3-line)' }}>
      <h2 style={{ width: '100%', font: 'var(--fj3-heading)' }}>{title}</h2>
      {children}
    </section>
  );
}

export default function FigmaKit() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'auto', padding: '24px 20px 80px', background: 'var(--fj3-bg)' }} data-scroll-root>
      <h1 style={{ font: 'var(--fj3-title)' }}>Kisani Partner components</h1>

      <Group title="Brand" row>
        <C name="Logo/Size=large">
          <PartnerLogo height={140} />
        </C>
        <C name="Logo/Size=small">
          <PartnerLogo height={64} />
        </C>
      </Group>

      <Group title="Buttons" row>
        {(['primary', 'secondary', 'tonal', 'ghost', 'danger'] as const).flatMap((v) =>
          (['lg', 'md', 'sm'] as const).map((sz) => (
            <C key={v + sz} name={`Button/Variant=${v}, Size=${sz}, State=default`}>
              <Button variant={v} size={sz} icon={sz === 'sm' ? <Plus aria-hidden /> : undefined}>
                {sz === 'sm' ? 'Add' : 'Continue'}
              </Button>
            </C>
          )),
        )}
        <C name="Button/Variant=primary, Size=lg, State=loading">
          <Button size="lg" loading>
            Submitting
          </Button>
        </C>
        <C name="Button/Variant=primary, Size=lg, State=disabled">
          <Button size="lg" disabled>
            Submit
          </Button>
        </C>
        <C name="Button/Variant=primary, Size=lg, State=block" width={W}>
          <Button size="lg" block icon={<Send aria-hidden />}>
            Submit for approval
          </Button>
        </C>
        <C name="Button/Variant=secondary, Size=lg, State=block" width={W}>
          <Button size="lg" block variant="secondary" iconRight={<ArrowRight aria-hidden />}>
            Continue
          </Button>
        </C>
        <C name="Icon button/Variant=surface">
          <IconButton label="Notifications" badge={8}>
            <LanguageIcon aria-hidden />
          </IconButton>
        </C>
        <C name="Back button/Tone=surface">
          <BackButton onClick={noop} />
        </C>
        <C name="Back button/Tone=close">
          <BackButton onClick={noop} close />
        </C>
      </Group>

      <Group title="Inputs">
        <C name="Text field/State=empty" width={W}>
          <TextField label="Full name" required placeholder="Enter full name" prefix={<UserRound aria-hidden width={20} height={20} />} />
        </C>
        <C name="Text field/State=filled" width={W}>
          <TextField label="Full name" required value="Sumita Kumari" onChange={noop} prefix={<UserRound aria-hidden width={20} height={20} />} />
        </C>
        <C name="Text field/State=error" width={W}>
          <TextField label="IFSC code" required value="HDFC123" onChange={noop} error="IFSC has 11 characters, like SBIN0000356." />
        </C>
        <C name="Text field/State=optional" width={W}>
          <TextField label="Email address" optional placeholder="Enter email ID" />
        </C>
        <C name="Text field/State=read only" width={W}>
          <TextField label="Mobile number" value="+91 90000 00001" readOnly disabled onChange={noop} hint="To change your number, contact support." />
        </C>
        <C name="Phone field/State=empty" width={W}>
          <PhoneField label="Registered mobile number" required value="" onChange={noop} />
        </C>
        <C name="Phone field/State=filled" width={W}>
          <PhoneField label="Registered mobile number" required value="98765 43210" onChange={noop} />
        </C>
        <C name="User ID field" width={W}>
          <UserIdField label="User ID" value="" onChange={noop} />
        </C>
        <C name="Password field" width={W}>
          <PasswordField label="Password" value="" onChange={noop} />
        </C>
        <C name="Text area" width={W}>
          <TextArea label="Remarks" placeholder="Enter remarks" maxLength={500} />
        </C>
        <C name="Select/State=empty" width={W}>
          <PickField label="Highest education" required value="" onChange={noop} options={[{ value: 'a', label: 'High school' }]} placeholder="Select education level" />
        </C>
        <C name="Select/State=filled" width={W}>
          <PickField label="Highest education" required value="a" onChange={noop} options={[{ value: 'a', label: 'High school' }]} />
        </C>
        <C name="Select/State=error" width={W}>
          <PickField label="Document" required value="" onChange={noop} options={[]} placeholder="Select document" error="Select a document." />
        </C>
        <C name="Multi select/State=none" width={W}>
          <MultiPickField label="Village" value={[]} onChange={noop} allLabel="All villages" options={[{ value: 'Lonar', label: 'Lonar' }]} />
        </C>
        <C name="Multi select/State=selected" width={W}>
          <MultiPickField label="Village" value={['Lonar', 'Mehkar']} onChange={noop} allLabel="All villages" options={[{ value: 'Lonar', label: 'Lonar' }, { value: 'Mehkar', label: 'Mehkar' }]} />
        </C>
        <C name="Date field/State=empty" width={W}>
          <DateField label="Date of birth" value="" onChange={noop} placeholder="DD/MM/YYYY" />
        </C>
        <C name="Date field/State=filled" width={W}>
          <DateField label="Date of birth" value="1992-08-14" onChange={noop} />
        </C>
        <C name="Computed field" width={W}>
          <ComputedField label="Total cost (₹)" value="₹ 4,320.00" explain="Fuel cost + rent + labour." />
        </C>
        <C name="Search/State=empty" width={W}>
          <SearchBox value="" onChange={noop} placeholder="Search name, ID or phone" label="Search farmers" />
        </C>
        <C name="Search/State=filled" width={W}>
          <SearchBox value="Lonar" onChange={noop} placeholder="Search name, ID or phone" label="Search farmers" />
        </C>
      </Group>

      <Group title="Controls" row>
        <C name="Chip/State=selected">
          <Chip selected count={9}>
            All
          </Chip>
        </C>
        <C name="Chip/State=default">
          <Chip count={1}>Awaiting approval</Chip>
        </C>
        <C name="Filter chip/State=on">
          <FilterChip on onClick={noop} count={8}>
            Verified
          </FilterChip>
        </C>
        <C name="Filter chip/State=off">
          <FilterChip on={false} onClick={noop} count={6}>
            Unverified
          </FilterChip>
        </C>
        <C name="Filter button/Type=label, Active=no">
          <FilterButton count={0} onClick={noop} />
        </C>
        <C name="Filter button/Type=label, Active=yes">
          <FilterButton count={2} onClick={noop} />
        </C>
        <C name="Filter button/Type=icon, Active=no">
          <FilterButton compact count={0} onClick={noop} />
        </C>
        <C name="Filter button/Type=icon, Active=yes">
          <FilterButton compact count={1} onClick={noop} />
        </C>
        <C name="Segmented control/Options=2" width={W}>
          <Toggle label="Period" value="all" onChange={noop} options={[{ value: 'all', label: 'All time' }, { value: 'year', label: 'Year' }]} />
        </C>
        <C name="Segmented control/Options=3" width={W}>
          <Toggle label="Gender" value="Female" onChange={noop} options={[{ value: 'Female', label: 'Female' }, { value: 'Male', label: 'Male' }, { value: 'Other', label: 'Other' }]} />
        </C>
        <C name="Tabs/Count=3" width={W}>
          <SectionTabs label="Tabs" size="md" value="a" onChange={noop} items={[{ value: 'a', label: 'Overview' }, { value: 'b', label: 'Land & crops', count: 2 }, { value: 'c', label: 'Address' }]} />
        </C>
        <C name="Switch/State=on">
          <Switch checked onChange={noop} label="Notifications" />
        </C>
        <C name="Switch/State=off">
          <Switch checked={false} onChange={noop} label="Notifications" />
        </C>
        <C name="Counter">
          <Counter value={4} onChange={noop} label="plots" max={10} />
        </C>
      </Group>

      <Group title="Tags" row>
        {(
          [
            ['success', 'Verified'],
            ['warning', 'Pending'],
            ['danger', 'Booking rejected'],
            ['info', 'In review'],
            ['neutral', 'Cancellation approved'],
          ] as const
        ).map(([tone, text]) => (
          <C key={tone} name={`Status tag/Tone=${tone}`}>
            <StatusTag tone={tone}>{text}</StatusTag>
          </C>
        ))}
        <C name="Status tag/Tone=success, Icon=yes">
          <StatusTag tone="success" icon={<MapPin aria-hidden />}>
            Geo-fenced
          </StatusTag>
        </C>
      </Group>

      <Group title="Feedback">
        {(['info', 'success', 'warning', 'danger', 'neutral'] as const).map((tone) => (
          <C key={tone} name={`Note/Tone=${tone}`} width={W}>
            <Note tone={tone} icon={tone === 'danger' || tone === 'warning' ? <TriangleAlert aria-hidden /> : tone === 'success' ? <BadgeCheck aria-hidden /> : <Info aria-hidden />} title={tone === 'danger' ? 'Reason for rejection' : tone === 'warning' ? 'The farmer is unverified' : tone === 'success' ? 'Verified farmer' : 'Good to know'}>
              {tone === 'danger' ? 'No baler is free on this date. Please book another date.' : 'Approvals and payments are decided by Kisani Urjaa.'}
            </Note>
          </C>
        ))}
        <C name="Success mark">
          <SuccessMark size={72} label="Sent" />
        </C>
        <C name="Skeleton/Type=card" width={W}>
          <Skel h={120} r="var(--r-xl)" />
        </C>
        <C name="Skeleton/Type=list" width={W}>
          <SkelList count={2} thumb={44} />
        </C>
        <C name="Progress/Type=bar" width={W}>
          <Bar value={60} label="60% done" />
        </C>
        <C name="Progress/Type=ring">
          <Ring value={67} size={56} stroke={5} label="67%" />
        </C>
      </Group>

      <Group title="Empty states">
        <C name="Empty state/Kind=no farmers" width={W}>
          <EmptyState animation="records" title="No farmers yet" body="Farmers you register will appear here." />
        </C>
        <C name="Empty state/Kind=no results" width={W}>
          <EmptyState animation="search" title="No farmers found" body="Nothing matches “zzz”. Search by name, farmer ID, village or phone." action={<Button variant="secondary">Clear search and filters</Button>} />
        </C>
        <C name="Empty state/Kind=no land" width={W}>
          <EmptyState animation="pin" title="No land registered" body="Add land on your next visit to this farmer." compact />
        </C>
        <C name="Empty state/Kind=no crops" width={W}>
          <EmptyState animation="sprout" title="No active crops" body="Crops are added from the farmer’s land records." compact />
        </C>
        <C name="Empty state/Kind=no notifications" width={W}>
          <EmptyState animation="bell" title="You’re all caught up" body="New tasks, booking updates and payments will show here." />
        </C>
        <C name="Empty state/Kind=no tasks" width={W}>
          <EmptyState animation="records" title="No tasks here" body="Tasks from Kisani Urjaa will appear here." />
        </C>
        <C name="Error state/Kind=server" width={W}>
          <ErrorState error={apiError('server')} onRetry={noop} />
        </C>
        <C name="Error state/Kind=offline" width={W}>
          <ErrorState error={apiError('offline')} onRetry={noop} />
        </C>
      </Group>

      <Group title="Lists">
        <C name="Row/Type=link" width={W}>
          <RowGroup>
            <Row icon={<UserRound aria-hidden />} title="My profile" subtitle="80% complete" to="/profile/me" />
          </RowGroup>
        </C>
        <C name="Row/Type=value" width={W}>
          <RowGroup>
            <Row icon={<LanguageIcon aria-hidden />} title="Change language" value="English" to="/profile/language" />
          </RowGroup>
        </C>
        <C name="Row/Type=switch" width={W}>
          <RowGroup>
            <Row icon={<ShieldCheck aria-hidden />} title="Notifications" subtitle="Tasks, bookings, payments" trailing={<Switch checked onChange={noop} label="Notifications" />} />
          </RowGroup>
        </C>
        <C name="Row/Type=danger" width={W}>
          <RowGroup>
            <Row icon={<Trash2 aria-hidden />} title="Log out" danger onClick={noop} chevron={false} />
          </RowGroup>
        </C>
        <C name="Facts" width={W}>
          <Facts
            items={[
              { label: 'Area', value: '2.5 acres' },
              { label: 'Ownership', value: 'Owned' },
              { label: 'Crop', value: 'Paddy · Kharif 2026' },
            ]}
          />
        </C>
        <C name="Section head" width={W}>
          <SectionHead id="kit-sh" title="My tasks" meta="2 pending · 4 in progress" to="/tasks" action="View all" inset={false} />
        </C>
        <C name="Icon chip/Kind=task">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 24, padding: '0 8px', borderRadius: 12, background: 'var(--fj3-clay-100)', color: 'var(--fj3-clay-700)', font: '700 0.75rem/1 var(--font)' }}>
            <ClipboardList width={14} height={14} aria-hidden /> Task
          </span>
        </C>
        <C name="Icon chip/Kind=event">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 24, padding: '0 8px', borderRadius: 12, background: 'var(--fj3-info-bg)', color: 'var(--fj3-info-fg)', font: '700 0.75rem/1 var(--font)' }}>
            <CalendarDays width={14} height={14} aria-hidden /> Event
          </span>
        </C>
        <C name="Contact strip" width={W}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, font: 'var(--fj3-label)' }}>
            <Phone width={16} height={16} aria-hidden /> +91 90000 10257
          </span>
        </C>
      </Group>
    </div>
  );
}
