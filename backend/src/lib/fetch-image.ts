import { lookup } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { BlockList, isIP } from 'node:net'
/* Downloads a photo whose address came from a spreadsheet. The address is checked at the moment of connecting, so it can never reach our own network. */
const inside = new BlockList(); for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) inside.addSubnet(a, n, 'ipv4')
for (const [a, n] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96]] as const) inside.addSubnet(a, n, 'ipv6')
/* An IPv4 address written as ::ffff:… is matched by the IPv4 rules above. */
export const isPrivate = (ip: string) => inside.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4')
const safeLookup: any = (host: string, o: any, cb: any) => lookup(host, { ...o, all: true }, (e, list: any) => { if (e) return cb(e); if (!list.length || list.some((x: any) => isPrivate(x.address))) return cb(new Error('This address is not allowed')); o.all ? cb(null, list) : cb(null, list[0].address, list[0].family) })
export function fetchImage(address: string, hops = 3): Promise<Buffer> {
  return new Promise((ok, no) => {
    let u: URL; try { u = new URL(address) } catch { return no(new Error('Not a web address')) }
    if (!/^https?:$/.test(u.protocol) || (isIP(u.hostname.replace(/[[\]]/g, '')) && isPrivate(u.hostname.replace(/[[\]]/g, '')))) return no(new Error('This address is not allowed'))
    const q = (u.protocol === 'https:' ? https : http).get(u, { lookup: safeLookup, timeout: 15_000, headers: { 'user-agent': 'HelloKakinada-importer' } }, (r) => {
      if (r.statusCode! >= 300 && r.statusCode! < 400 && r.headers.location) { r.resume(); return hops ? fetchImage(new URL(r.headers.location, u).href, hops - 1).then(ok, no) : no(new Error('Too many redirects')) }
      if (r.statusCode !== 200) { r.resume(); return no(new Error(`HTTP ${r.statusCode}`)) }
      const parts: Buffer[] = []; let size = 0; r.on('data', (c) => { size += c.length; if (size > 10 * 1024 * 1024) q.destroy(new Error('Larger than 10 MB')); else parts.push(c) }); r.on('end', () => ok(Buffer.concat(parts))); r.on('error', no)
    }); q.on('timeout', () => q.destroy(new Error('Took too long'))); q.on('error', no)
  })
}
