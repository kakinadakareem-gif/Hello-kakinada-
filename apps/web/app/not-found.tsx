import Link from 'next/link'
export const metadata = { title: 'Page not found' }
export default () => <div className="wrap py-14"><h1>This page is not here</h1><p className="mt-3 max-w-[60ch]">The listing may have expired or been taken down. <Link className="link" href="/search/">Search all listings</Link> or <Link className="link" href="/">go to the homepage</Link>.</p></div>
