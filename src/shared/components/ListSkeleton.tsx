import { Skeleton, TableBody, TableCell, TableRow } from '@mui/material'

interface Props {
  rows?: number
  cols?: number
}

export default function ListSkeleton({ rows = 8, cols = 5 }: Props) {
  return (
    <TableBody>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <TableCell key={j}>
              <Skeleton variant="text" width={j === 0 ? 160 : 100} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  )
}
