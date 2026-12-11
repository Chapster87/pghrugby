"use server"

import type { Metadata, ResolvingMetadata } from "next"
import { socialsQuery } from "./contact.query"
import { executeQuery } from "@/lib/forgecms/execute-query"
import SidebarLayout from "@/layouts/sidebar"
import Heading from "@components/typography/heading"
import Text from "@/components/typography/text"
import ContactForm from "@/components/contact-form"

import contentStyles from "@/styles/content.module.css"
import s from "./styles.module.css"

export async function generateMetadata(
  props: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  // Build canonical URL for this route. It has no dynamic segment — reaching
  // for `props.params.slug` here produced a literal `/undefined` canonical.
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/contact`

  return {
    title: `Contact Us | Pittsburgh Forge Rugby Club`,
    description: `Get in touch with the Pittsburgh Forge Rugby Club for inquiries, support, or more information about our teams and events.`,
    alternates: {
      canonical: url.toString(),
    },
    openGraph: {
      title: `Contact Us | Pittsburgh Forge Rugby Club`,
      description: `Get in touch with the Pittsburgh Forge Rugby Club for inquiries, support, or more information about our teams and events.`,
      url: url.toString(),
      type: "website",
    },
    twitter: {
      title: `Contact Us | Pittsburgh Forge Rugby Club`,
      description: `Get in touch with the Pittsburgh Forge Rugby Club for inquiries, support, or more information about our teams and events.`,
    },
  } satisfies Metadata
}

export default async function ContactUs() {
  const { socialSettings } = await executeQuery(socialsQuery)

  return (
    <SidebarLayout>
      <div className={`${contentStyles.contentBlock} ${s.contactPage}`}>
        <div className={s.contactIntro}>
          <Heading level="h1" className={s.pageHeading}>
            Contact Us
          </Heading>
          <Text className={s.pageSubline}>
            Want to join the club, or have a question for a team? Reach us on
            social media — that is where we are quickest to answer — or send us
            an email below.
          </Text>
        </div>

        <ContactForm socialsData={socialSettings} />
      </div>
    </SidebarLayout>
  )
}
