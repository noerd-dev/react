import NoerdList from '../../components/list/NoerdList'
import type { ListData } from '../../components/list/types'

export default function ResourceList({ list }: { list: ListData }) {
    return <NoerdList list={list} />

    /*
     Options of <NoerdList>:

    <NoerdList list={list} footer={…}>                  (footer: a footer row below the list; ticked rows show the bulk actions instead)
        <p>…</p>                                         (children: above the rows, inside the scrolling body)
    </NoerdList>
    */
}
