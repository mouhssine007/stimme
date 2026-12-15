import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {AppText} from '@/components/ui'
import {Pill} from '@/components/journey/LibraryKit'
import {privacy,useAds} from './manager'

export function PrivacyOptions(){
 const show=useAds(s=>s.privacy)
 const [error,fail]=useState(false)
 const {t}=useTranslation()
 return show?<><Pill label={t('ads.privacy')} press={()=>void privacy().then(ok=>fail(!ok))}/>{error&&<AppText>{t('ads.failed')}</AppText>}</>:null
}
