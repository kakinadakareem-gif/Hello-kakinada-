import { useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { useApp } from '@/lib/state'
import { Btn, Page, T, Wait } from './ui'
export function Need({ children, why }: { children: ReactNode; why: string }) { const { me, ready } = useApp(), r = useRouter(); if (!ready) return <Wait />; return me ? <>{children}</> : <Page><T v="h1">Sign in first</T><T>{why}</T><Btn label="Sign in" onPress={() => r.push('/login')} /><Btn kind="line" label="Create an account" onPress={() => r.push('/register')} /></Page> }
