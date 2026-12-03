import { createBrowserRouter } from 'react-router'

import { Callback } from '~/callback'
import { Browse } from '~/pages/browse'
import { BuildPage } from '~/pages/build'
import { Checkout } from '~/pages/checkout'
import { CategoryPage, CollectionsPage } from '~/pages/collections'
import { Earnings } from '~/pages/earnings'
import { Experts } from '~/pages/experts'
import { AppPage, ListingPage, McpPage, PersonaPage, SkillPage, TemplatePage } from '~/pages/item'
import { JobPage, Jobs } from '~/pages/jobs'
import { Join } from '~/pages/join'
import { Login } from '~/login'
import { ListingForm, Listings } from '~/pages/listings'
import { ManagePage } from '~/pages/manage'
import { Missing } from '~/pages/missing'
import { BecomePartnerPage, ContactUsPage } from '~/pages/partner'
import { Setup } from '~/pages/setup'
import { Root } from '~/root'

export const routes = [
  {
    element: <Root />,
    children: [
      { path: '/', element: <Browse /> },
      { path: '/agents', element: <Browse kind="agent" /> },
      { path: '/experts', element: <Experts /> },
      { path: '/experts/join', element: <Join /> },
      { path: '/experts/:id', element: <ListingPage /> },
      { path: '/personas', element: <Browse kind="persona" /> },
      { path: '/capabilities', element: <Browse kind="capability" /> },
      { path: '/apps', element: <Browse kind="app" /> },
      { path: '/skills', element: <Browse kind="skill" /> },
      { path: '/mcp', element: <Browse kind="mcp" /> },
      { path: '/tools', element: <Browse kind="tool" /> },
      { path: '/templates', element: <Browse kind="template" /> },
      { path: '/collections', element: <CollectionsPage /> },
      { path: '/collections/:slug', element: <CollectionsPage /> },
      { path: '/categories/:slug', element: <CategoryPage /> },
      { path: '/manage', element: <ManagePage /> },
      { path: '/build', element: <BuildPage /> },
      { path: '/partners', element: <BecomePartnerPage /> },
      { path: '/contact', element: <ContactUsPage /> },
      { path: '/auth/callback', element: <Callback /> },
      { path: '/login', element: <Login /> },
      { path: '/signup', element: <Login mode="signup" /> },
      { path: '/l/:id', element: <ListingPage /> },
      { path: '/personas/:slug', element: <PersonaPage /> },
      { path: '/apps/:org/:name', element: <AppPage /> },
      { path: '/skills/:name', element: <SkillPage /> },
      { path: '/mcp/:id', element: <McpPage /> },
      { path: '/templates/:slug', element: <TemplatePage /> },
      { path: '/checkout/:id', element: <Checkout /> },
      { path: '/jobs', element: <Jobs role="buyer" /> },
      { path: '/jobs/:id', element: <JobPage /> },
      { path: '/sell', element: <Setup /> },
      { path: '/sell/listings', element: <Listings /> },
      { path: '/sell/listings/new', element: <ListingForm /> },
      { path: '/sell/listings/:id', element: <ListingForm /> },
      { path: '/sell/jobs', element: <Jobs role="seller" /> },
      { path: '/sell/earnings', element: <Earnings /> },
      { path: '*', element: <Missing /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
