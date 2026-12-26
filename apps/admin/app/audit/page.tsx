'use client'
import { Head, List } from '@/components/kit'
import { dateTime } from '@/lib/format'
export default () => <><Head title="Audit log" /><List path="/admin/audit" filters={[{ key: 'action', label: 'Search action' }]} cols={() => [['When', (x) => dateTime(x.createdAt)], ['Who', (x) => x.actor], ['Action', (x) => x.action], ['On', (x) => <>{x.entity}<br /><span className="text-[.85rem] text-soft">{x.entityId}</span></>], ['Details', (x) => x.data && <pre className="max-w-[60ch] whitespace-pre-wrap break-words font-sans text-[.9rem]">{JSON.stringify(x.data)}</pre>]]} /></>
