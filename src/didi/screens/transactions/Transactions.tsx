import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownLeft, ChevronRight, Info, Landmark, Plus, Star, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { Chip, ChipRow, Toggle } from '@/d3/ui/Controls';
import { SWAP } from '@/d3/motion/tokens';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Note, SkelList, StatusTag } from '../../ui/Blocks';
import { Section, useLoad } from '../../ui/Kit';
import { didi, useDidi } from '../../store';
import { lastFour, type BankAccount } from '../../data/bank';
import { TRANSACTIONS, TXN_RANGES, TXN_STATUS, filterTxns, totals, type TxnRange, type TxnStatus } from '../../data/money';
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
    <Section title="Bank accounts" id="ba" aside={<span className={s.accCount}>{accounts.length}</span>}>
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

export default function Transactions() {
  const [status, setStatus] = useState<TxnStatus | 'all'>('all');
  const [range, setRange] = useState<TxnRange>('90');
  const load = useLoad('txns');
  const list = filterTxns(TRANSACTIONS, status, range);
  const sum = totals(filterTxns(TRANSACTIONS, 'all', range));
  return (
    <Screen title="My transactions" backTo="/home">
      <PageTitle kicker="Payments to you" title="My transactions" />
      <div className={s.page}>
        <div className={s.summary}>
          <span className={s.kicker}>Credited · {TXN_RANGES.find((r) => r.value === range)?.label}</span>
          <motion.strong key={`${range}-${sum.credited}`} className={s.total} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            {formatCurrency(sum.credited)}
          </motion.strong>
          <div className={s.split}>
            <span>
              <small>Pending</small>
              <strong>{formatCurrency(sum.pending)}</strong>
            </span>
            <span>
              <small>Failed</small>
              <strong>{formatCurrency(sum.failed)}</strong>
            </span>
            <span>
              <small>Records</small>
              <strong>{filterTxns(TRANSACTIONS, 'all', range).length}</strong>
            </span>
          </div>
        </div>

        <Accounts />

        <div className={s.filters}>
          <Toggle label="Date range" value={range} onChange={setRange} options={TXN_RANGES} />
          <ChipRow label="Status" className={s.chips}>
            <Chip selected={status === 'all'} onClick={() => setStatus('all')}>
              All
            </Chip>
            {(Object.keys(TXN_STATUS) as TxnStatus[]).map((k) => (
              <Chip key={k} selected={status === k} onClick={() => setStatus(k)} count={filterTxns(TRANSACTIONS, k, range).length}>
                {TXN_STATUS[k].label}
              </Chip>
            ))}
          </ChipRow>
        </div>

        {load.status === 'loading' ? (
          <SkelList count={4} thumb={44} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${status}-${range}`} {...SWAP}>
              {list.length ? (
                <ul className={s.list}>
                  {list.map((t) => (
                    <li key={t.id}>
                      <Link to={to(`/transactions/${t.id}`)} className={s.row}>
                        <span className={`${s.icon} ${s[`i_${t.status}`]}`}>
                          <ArrowDownLeft aria-hidden />
                        </span>
                        <span className={s.text}>
                          <strong>{t.title}</strong>
                          <small>
                            {formatDate(t.date, 'medium')} · {t.method}
                          </small>
                        </span>
                        <span className={s.amount}>
                          <strong className={t.status === 'failed' ? s.struck : ''}>{formatCurrency(t.amount)}</strong>
                          <StatusTag tone={TXN_STATUS[t.status].tone}>{TXN_STATUS[t.status].label}</StatusTag>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState animation="records" title="No transactions" body="Nothing matches this status and date range." action={<Button variant="secondary" onClick={() => (setStatus('all'), setRange('all'))}>Show all</Button>} compact />
              )}
            </motion.div>
          </AnimatePresence>
        )}
        <div className={s.gutter}>
          <Note tone="info" icon={<Info aria-hidden />}>
            These records come from Kisani Urjaa. For a question about a payment, contact support with its reference number.
          </Note>
        </div>
      </div>
    </Screen>
  );
}
