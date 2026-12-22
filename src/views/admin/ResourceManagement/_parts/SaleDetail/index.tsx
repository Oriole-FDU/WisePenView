import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import AppDisplayDialog from '@/components/business/AppDisplayDialog';
import { useAdminService } from '@/domains';
import type { AuditTarget } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';

import styles from '../../_common/style.module.scss';
import AuditDialog from '../AuditDialog';
import type { SaleDetailProps } from './index.type';

export default function SaleDetail({ row, onClose }: SaleDetailProps) {
  const { t, i18n } = useTranslation(['admin', 'common', 'resource']);
  const service = useAdminService();
  const [target, setTarget] = useState<AuditTarget>();
  const detail = useApi(
    () => service.getSaleInfo({ resourceId: row.resourceId, marketGroupId: row.marketGroupId }),
    { showErrorToast: false }
  );
  const sale = detail.data;
  const stale = sale && (sale.status !== row.status || sale.offerVersion !== row.offerVersion);
  const available = sale && !detail.error && !detail.loading && !stale;
  const pending = sale?.status === 'PENDING_REVIEW';
  const published = sale?.status === 'PUBLISHED';
  return (
    <>
      <AppDisplayDialog
        isOpen
        size="lg"
        title={t('market.detail')}
        onOpenChange={(open) => {
          if (!open && !target) onClose();
        }}
        footer={
          <div className={styles.actions}>
            <AppButton variant="ghost" onPress={onClose}>
              {t('market.close')}
            </AppButton>
            {available && (pending || published) && (
              <AppButton variant="danger" onPress={() => setTarget('BANNED')}>
                {t('market.do.BANNED')}
              </AppButton>
            )}
            {available && published && (
              <AppButton variant="secondary" onPress={() => setTarget('OFF_SHELF')}>
                {t('market.do.OFF_SHELF')}
              </AppButton>
            )}
            {available && pending && (
              <>
                <AppButton variant="secondary" onPress={() => setTarget('REJECTED')}>
                  {t('market.do.REJECTED')}
                </AppButton>
                <AppButton onPress={() => setTarget('PUBLISHED')}>
                  {t('market.do.PUBLISHED')}
                </AppButton>
              </>
            )}
          </div>
        }
      >
        <div className={styles.stack}>
          <h3>{row.resourceName}</h3>
          <dl className={styles.info}>
            <div>
              <dt>{t('market.id')}</dt>
              <dd>{row.resourceId}</dd>
            </div>
            <div>
              <dt>{t('market.type')}</dt>
              <dd>{row.resourceType}</dd>
            </div>
            <div>
              <dt>{t('market.group')}</dt>
              <dd>{row.marketGroupId}</dd>
            </div>
            <div>
              <dt>{t('market.owner')}</dt>
              <dd>{row.ownerId}</dd>
            </div>
          </dl>
          {row.excerpt && <p>{row.excerpt}</p>}
          {detail.loading && <p role="status">{t('market.loading')}</p>}
          {detail.error && (
            <div role="alert" className={styles.error}>
              {parseErrorMessage(detail.error)}{' '}
              <AppButton variant="secondary" onPress={detail.refresh}>
                {t('actions.retry', { ns: 'common' })}
              </AppButton>
            </div>
          )}
          {stale && (
            <p role="alert" className={styles.error}>
              {t('market.stale')}
            </p>
          )}
          {sale && !detail.error && !detail.loading && (
            <>
              <dl className={styles.info}>
                <div>
                  <dt>{t('market.status')}</dt>
                  <dd>
                    <span className={styles.badge} data-state={sale.status}>
                      {t(`market.state.${sale.status}`)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>{t('market.version')}</dt>
                  <dd>v{sale.offerVersion}</dd>
                </div>
                <div>
                  <dt>{t('market.preview')}</dt>
                  <dd>{sale.reviewContentPercentage}%</dd>
                </div>
                <div>
                  <dt>{t('market.access')}</dt>
                  <dd>
                    {sale.reviewActions
                      ?.map((action) => t(`permission.actions.${action}`, { ns: 'resource' }))
                      .join(' · ') || '—'}
                  </dd>
                </div>
              </dl>
              <section>
                <h4>{t('market.tiers')}</h4>
                {sale.marketSaleTiers.map((tier) => (
                  <div className={styles.tier} key={tier.offerId}>
                    <strong>{t('market.price', { value: tier.price })}</strong>
                    <span>
                      {tier.grantedActions
                        .map((action) => t(`permission.actions.${action}`, { ns: 'resource' }))
                        .join(' · ') || '—'}
                    </span>
                  </div>
                ))}
              </section>
              {sale.auditAt !== null && (
                <section>
                  <h4>{t('market.latest')}</h4>
                  <time>{new Date(sale.auditAt).toLocaleString(i18n.language)}</time>
                  {sale.auditMessage && <p>{sale.auditMessage}</p>}
                </section>
              )}
            </>
          )}
        </div>
      </AppDisplayDialog>
      {target && sale && (
        <AuditDialog
          target={target}
          row={row}
          sale={sale}
          onClose={() => setTarget(undefined)}
          onDone={onClose}
          onReload={() => {
            setTarget(undefined);
            detail.refresh();
          }}
        />
      )}
    </>
  );
}
