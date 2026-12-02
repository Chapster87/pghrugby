import Heading from "@/components/typography/heading"
import Text from "@/components/typography/text"
import StripeBuyButton from "../stripe-buy-button"
import VenmoDialog from "../venmo-dialog"
import s from "./style.module.css"

/**
 * One membership tier: its donation rate, its benefits, and the ways to pay.
 *
 * Payment offers Stripe first (a monthly and a yearly Buy Button), with Venmo as
 * the alternative. The Stripe buttons are skipped when no publishable key is
 * configured, leaving Venmo alone rather than a dead button.
 *
 * @param tierName - Tier title, e.g. "Diamond Membership"
 * @param annualDonation - Rate spelled out, e.g. "$250/month or $2,500/year"
 * @param benefits - Privileges the tier conveys
 * @param buyButtonIds - Stripe Buy Button ids for the monthly and yearly price
 * @param publishableKey - Publishable key of the account owning those buttons
 */
export default function TierTable({
  tierName,
  annualDonation,
  benefits,
  buyButtonIds,
  publishableKey,
}: {
  tierName: string
  annualDonation: string
  benefits: string[]
  buyButtonIds: { monthly: string; yearly: string }
  publishableKey?: string
}) {
  return (
    <table>
      <thead>
        <tr>
          <th colSpan={3}>
            {/* An h2 keeps the outline intact under the page's h1 while showing
                at title size, as the live page's tier headings do. */}
            <Heading level="h2" display="h3">
              {tierName}
            </Heading>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr className={s.tierRow}>
          <td className={`${s.tierCell} ${s.annualDonation}`}>
            <Text>
              <strong>Annual Donation:</strong>
              <br />
              {annualDonation}
            </Text>
          </td>
          <td className={`${s.tierCell} ${s.benefits}`}>
            <Text>
              <strong>Benefits:</strong>
            </Text>
            <ul>
              {benefits.map((benefit, index) => (
                <li key={index}>
                  <Text>{benefit}</Text>
                </li>
              ))}
            </ul>
          </td>
          <td className={`${s.tierCell} ${s.paymentOptions}`}>
            {publishableKey && (
              <div className={s.stripeButtons}>
                <StripeBuyButton
                  buyButtonId={buyButtonIds.monthly}
                  publishableKey={publishableKey}
                />
                <StripeBuyButton
                  buyButtonId={buyButtonIds.yearly}
                  publishableKey={publishableKey}
                />
              </div>
            )}
            <div className={s.divider}>OR</div>
            <VenmoDialog />
          </td>
        </tr>
      </tbody>
    </table>
  )
}
