import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownLeft, ChevronRight, Info, Landmark, Plus, Star, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { Chip, ChipRow, SectionTabs, Toggle } from '@/d3/ui/Controls';
import { SWAP } from '@/d3/motion/tokens';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Note, SkelList, StatusTag } from '../../ui/Blocks';
import { Section, useLoad } from '../../ui/Kit';
import { didi, useDidi } from '../../store';
import { lastFour, type BankAccount } from '../../data/bank';
import { TRANSACTIONS, TXN_RANGES, filterTxns, totals, txnYears, type TxnRange } from '../../data/money';
import { to } from '../../paths';
import s from './Transactions.module.css';

function Accounts() {
  const accounts = useDidi((st) => st.bankAccounts);
  const [open, setOpen] = useState<BankAccount | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const toast = useToast();
  const sorted = [...accounts].sort((a, b) => Number(b.primary) - Number(a.primary));
  const close = () => (setOpen(null), setConfirmDel(false));
  return (
    <Section>
      <div className={s.accounts}>
        {sorted.length > 0 && (
          <ul className={s.accList}>
            {sorted.map((a) => (
              <li key={a.id}>
                <button type="button" className={s.accRow} onClick={() => setOpen(a)}>
                  <span className={s.accIcon} aria-hidden>
                    <Landmark />
                  </span>
                  <span className={s.text}>
                    <strong>Account ending in {lastFour(a.number)}</strong>
                    <small>
                      {a.bank} · {a.ifsc}
                    </small>
                    {a.primary && (
                      <span className={s.accTag}>
                        <StatusTag tone="success">Primary</StatusTag>
                      </span>
                    )}
                  </span>
                  <ChevronRight aria-hidden className={s.accChev} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button block variant="secondary" icon={<Plus aria-hidden />} to="/transactions/accounts/new">
          Add bank account
        </Button>
      </div>

      <Sheet
        open={!!open}
        onClose={close}
        title={open ? `Account ending in ${lastFour(open.number)}` : ''}
        footer={
          open && !open.primary ? (
            confirmDel ? (
              <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
                <Button block variant="danger" icon={<Trash2 aria-hidden />} onClick={() => (didi.removeBankAccount(open.id), toast({ message: `Account ending in ${lastFour(open.number)} removed`, tone: 'info' }), close())}>
                  Remove account
                </Button>
                <Button block variant="ghost" onClick={() => setConfirmDel(false)}>
                  Keep it
                </Button>
              </div>
            ) : (
              <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
                <Button block icon={<Star aria-hidden />} onClick={() => (didi.setPrimaryAccount(open.id), toast({ message: `Account ending in ${lastFour(open.number)} is now primary`, tone: 'success' }), close())}>
                  Make primary
                </Button>
                <Button block variant="ghost" icon={<Trash2 aria-hidden />} onClick={() => setConfirmDel(true)}>
                  Remove account
                </Button>
              </div>
            )
          ) : undefined
        }
      >
        {open && (
          <div className={s.accSheet}>
            {open.primary && <StatusTag tone="success">Primary account</StatusTag>}
            <dl className={s.accFacts}>
              <div>
                <dt>Account number</dt>
                <dd>···· ···· {lastFour(open.number)}</dd>
              </div>
              <div>
                <dt>Account holder name</dt>
                <dd>{open.holder}</dd>
              </div>
              <div>
                <dt>Bank name</dt>
                <dd>{open.bank}</dd>
              </div>
              <div>
                <dt>Bank branch name</dt>
                <dd>{open.branch}</dd>
              </div>
              <div>
                <dt>IFSC code</dt>
                <dd>{open.ifsc}</dd>
              </div>
              <div>
                <dt>Added on</dt>
                <dd>{formatDate(open.addedOn, 'medium')}</dd>
              </div>
            </dl>
            {open.primary ? <p className={s.accHint}>To change your primary account, open another account and choose Make primary.</p> : confirmDel ? <p className={s.accHint}>Remove this account from your list? You can add it again later.</p> : null}
          </div>
        )}
      </Sheet>
    </Section>
  );
}

type Tab = 'txns' | 'accounts';

export default function Transactions() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'accounts' ? 'accounts' : 'txns';
  const [range, setRange] = useState<TxnRange>('all');
  const years = txnYears(TRANSACTIONS);
  const [year, setYear] = useState(years[0]);
  const load = useLoad('txns');
  const accounts = useDidi((st) => st.bankAccounts.length);
  const list = filterTxns(TRANSACTIONS, range, year);
  const sum = totals(list);
  return (
    <Screen title="My transactions" backTo="/home">
      <PageTitle kicker="Payments to you" title="My transactions" />
      <div className={s.page}>
        <div className={s.tabs}>
          <SectionTabs
            label="My transactions"
            value={tab}
            onChange={(v) => setParams(v === 'accounts' ? { tab: 'accounts' } : {}, { replace: true })}
            items={[
              { value: 'txns', label: 'Transactions' },
              { value: 'accounts', label: 'Bank accounts', count: accounts },
            ]}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tab === 'accounts' ? (
            <motion.div key="accounts" className={s.pane} {...SWAP}>
              <Accounts />
            </motion.div>
          ) : (
            <motion.div key="txns" className={s.pane} {...SWAP}>
              <div className={s.summary}>
                <span className={s.kicker}>Credited · {range === 'year' ? year : 'All time'}</span>
                <motion.strong key={`${range}-${year}-${sum.credited}`} className={s.total} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  {formatCurrency(sum.credited)}
                </motion.strong>
                <div className={s.split}>
                  <span>
                    <small>Payments</small>
                    <strong>{sum.count}</strong>
                  </span>
                  <span>
                    <small>Last credited</small>
                    <strong>{sum.last ? formatDate(sum.last, 'medium') : '—'}</strong>
                  </span>
                </div>
              </div>

              <div className={s.filters}>
                <Toggle label="Period" value={range} onChange={setRange} options={TXN_RANGES} />
                {range === 'year' && (
                  <ChipRow label="Year" className={s.years}>
                    {years.map((y) => (
                      <Chip key={y} selected={year === y} onClick={() => setYear(y)} count={filterTxns(TRANSACTIONS, 'year', y).length}>
                        {y}
                      </Chip>
                    ))}
                  </ChipRow>
                )}
              </div>

              {load.status === 'loading' ? (
                <SkelList count={4} thumb={44} />
              ) : load.status === 'error' ? (
                <ErrorState error={load.error} onRetry={load.retry} />
              ) : list.length ? (
                <ul className={s.list}>
                  {list.map((x) => (
                    <li key={x.id}>
                      <Link to={to(`/transactions/${x.id}`)} className={s.row}>
                        <span className={`${s.icon} ${s.i_credited}`}>
                          <ArrowDownLeft aria-hidden />
                        </span>
                        <span className={s.text}>
                          <strong>{x.title}</strong>
                          <small>
                            {formatDate(x.date, 'medium')} · {x.method}
                          </small>
                        </span>
                        <span className={s.amount}>
                          <strong>{formatCurrency(x.amount)}</strong>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState animation="records" title="No transactions" body={`Nothing was credited in ${year}.`} action={<Button variant="secondary" onClick={() => setRange('all')}>Show all</Button>} compact />
              )}
              {range === 'year' && (
                <div className={s.gutter}>
                  <Note tone="info" icon={<Info aria-hidden />}>
                    These records come from Kisani Urjaa. For a question about a payment, contact support with its reference number.
                  </Note>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Screen>
  );
}
