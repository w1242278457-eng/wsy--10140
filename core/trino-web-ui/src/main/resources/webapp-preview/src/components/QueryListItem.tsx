/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import React from 'react'
import { Alert, Box, Chip, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import AvTimerIcon from '@mui/icons-material/AvTimer'
import BadgeIcon from '@mui/icons-material/Badge'
import BrokenImageIcon from '@mui/icons-material/BrokenImage'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DevicesIcon from '@mui/icons-material/Devices'
import DownloadingIcon from '@mui/icons-material/Downloading'
import ErrorIcon from '@mui/icons-material/Error'
import FunctionsIcon from '@mui/icons-material/Functions'
import GroupsIcon from '@mui/icons-material/Groups'
import HighlightOff from '@mui/icons-material/HighlightOff'
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import Memory from '@mui/icons-material/Memory'
import NotStartedIcon from '@mui/icons-material/NotStarted'
import PlayCircleIcon from '@mui/icons-material/PlayCircle'
import QueryBuilderIcon from '@mui/icons-material/QueryBuilder'
import TimerIcon from '@mui/icons-material/Timer'
import { CodeBlock } from './CodeBlock.tsx'
import { QueryProgressBar } from './QueryProgressBar'
import { QueryInfo } from '../api/webapp/api.ts'
import {
    formatDataSizeBytes,
    formatShortTime,
    parseAndFormatDataSize,
    truncateString,
    getHumanReadableState,
} from '../utils/utils.ts'
import { styled } from '@mui/material/styles'
import { Link as RouterLink } from 'react-router-dom'
import { SvgIconProps } from '@mui/material/SvgIcon'

interface IQueryListItemProps {
    queryInfo: QueryInfo
}

const getErrorSummary = (queryInfo: QueryInfo): string => {
    if (queryInfo.state !== 'FAILED') {
        return ''
    }
    const errorParts: string[] = []
    if (queryInfo.errorType) {
        errorParts.push(queryInfo.errorType.replace(/_/g, ' '))
    }
    if (queryInfo.errorCode?.name) {
        errorParts.push(queryInfo.errorCode.name)
    }
    return errorParts.length > 0 ? errorParts.join(' - ') : 'QUERY FAILED'
}

const safeGetErrorType = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.errorType) {
        return 'ERROR'
    }
    return queryInfo.errorType.replace(/_/g, ' ')
}

const safeGetErrorCodeName = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.errorCode?.name) {
        return ''
    }
    return queryInfo.errorCode.name
}

const safeGetErrorCodeCode = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.errorCode?.code) {
        return 'N/A'
    }
    return queryInfo.errorCode.code
}

const safeGetQueuedTime = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.queryStats?.queuedTime) {
        return '0ms'
    }
    return queryInfo.queryStats.queuedTime
}

const safeGetElapsedTime = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.queryStats?.elapsedTime) {
        return '0ms'
    }
    return queryInfo.queryStats.elapsedTime
}

const safeGetExecutionTime = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.queryStats?.executionTime) {
        return '0ms'
    }
    return queryInfo.queryStats.executionTime
}

const safeGetTotalCpuTime = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.queryStats?.totalCpuTime) {
        return '0ms'
    }
    return queryInfo.queryStats.totalCpuTime
}

const safeGetSessionUser = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.sessionUser) {
        return 'N/A'
    }
    return queryInfo.sessionUser
}

const safeGetSessionSource = (queryInfo: QueryInfo | null | undefined): string => {
    if (!queryInfo?.sessionSource) {
        return 'N/A'
    }
    return queryInfo.sessionSource
}

const safeIsQueuedState = (queryInfo: QueryInfo | null | undefined): boolean => {
    return queryInfo?.state === 'QUEUED'
}

const safeIsRunningAndFullyBlocked = (queryInfo: QueryInfo | null | undefined): boolean => {
    return queryInfo?.state === 'RUNNING' && queryInfo?.queryStats?.fullyBlocked === true
}

const safeGetBlockedReasons = (queryInfo: QueryInfo | null | undefined): string[] => {
    if (!queryInfo?.queryStats?.blockedReasons || !Array.isArray(queryInfo.queryStats.blockedReasons)) {
        return []
    }
    return queryInfo.queryStats.blockedReasons
}

const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch {
        // Fall through to fallback method
    }

    try {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.left = '-9999px'
        textarea.style.top = '-9999px'
        textarea.setAttribute('readonly', '')
        document.body.appendChild(textarea)
        textarea.select()
        textarea.setSelectionRange(0, text.length)
        const success = document.execCommand('copy')
        document.body.removeChild(textarea)
        return success
    } catch {
        return false
    }
}

const buildErrorSummaryText = (queryInfo: QueryInfo): string => {
    const lines: string[] = []
    lines.push(`Query ${queryInfo.queryId} FAILED`)
    lines.push(`Error Type: ${safeGetErrorType(queryInfo)}`)
    lines.push(`Error Code: ${safeGetErrorCodeName(queryInfo) || 'N/A'} (${safeGetErrorCodeCode(queryInfo)})`)
    lines.push(`State: ${getHumanReadableState(queryInfo)}`)
    lines.push(`Elapsed Time: ${safeGetElapsedTime(queryInfo)}`)
    lines.push(`Queued Time: ${safeGetQueuedTime(queryInfo)}`)
    lines.push(`Execution Time: ${safeGetExecutionTime(queryInfo)}`)
    lines.push(`User: ${safeGetSessionUser(queryInfo)}`)
    lines.push(`Source: ${safeGetSessionSource(queryInfo)}`)

    if (queryInfo.queryStats?.fullyBlocked) {
        const blockedReasons = safeGetBlockedReasons(queryInfo)
        if (blockedReasons.length > 0) {
            lines.push(`Blocked Reasons: ${blockedReasons.join(', ')}`)
        }
    }

    return lines.join('\n')
}

const StyledLink = styled(RouterLink)(({ theme }) => ({
    textDecoration: 'none',
    color: theme.palette.info.main,
    '&:hover': {
        textDecoration: 'underline',
    },
    fontSize: 14,
    fontWeight: 500,
}))

export const QueryListItem = (props: IQueryListItemProps) => {
    const { queryInfo } = props

    const stripQueryTextWhitespace = (queryText: string) => {
        const maxLines = 6
        const lines = queryText.split('\n')
        let minLeadingWhitespace = -1
        for (let i = 0; i < lines.length; i++) {
            if (minLeadingWhitespace === 0) {
                break
            }

            if (lines[i].trim().length === 0) {
                continue
            }

            const leadingWhitespace = lines[i].search(/\S/)

            if (leadingWhitespace > -1 && (leadingWhitespace < minLeadingWhitespace || minLeadingWhitespace === -1)) {
                minLeadingWhitespace = leadingWhitespace
            }
        }

        let formattedQueryText = ''

        for (let i = 0; i < lines.length; i++) {
            const trimmedLine = lines[i].substring(minLeadingWhitespace).replace(/\s+$/g, '')

            if (trimmedLine.length > 0) {
                formattedQueryText += trimmedLine
                if (i < maxLines - 1) {
                    formattedQueryText += '\n'
                } else {
                    formattedQueryText += '\n...'
                    break
                }
            }
        }

        return formattedQueryText
    }

    const renderTextWithIcon = (
        icon: React.ReactElement<SvgIconProps>,
        title: string,
        tooltip: string,
        spacing: number = 0,
        color: SvgIconProps['color'] = 'inherit'
    ) => {
        const smallIcon = React.cloneElement(icon, { fontSize: 'small', color: color })

        return (
            <Tooltip placement="top-start" title={tooltip}>
                <Box display="flex" alignItems="center">
                    {smallIcon}
                    <Typography variant="body2" ml={spacing}>
                        {title}
                    </Typography>
                </Box>
            </Tooltip>
        )
    }

    return (
        <Grid container spacing={1}>
            <Grid size={{ xs: 12, lg: 4 }}>
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        pb: 1,
                        mb: 1,
                        borderBottom: '1px solid #ccc',
                    }}
                >
                    <Box>
                        <Tooltip placement="top-start" title="Query ID">
                            <StyledLink to={`/queries/${queryInfo.queryId}`}>{queryInfo.queryId}</StyledLink>
                        </Tooltip>
                    </Box>
                    <Box>
                        <Tooltip placement="top-start" title="Submit time">
                            <Typography variant="body2">
                                {formatShortTime(new Date(Date.parse(queryInfo.queryStats.createTime)))}
                            </Typography>
                        </Tooltip>
                    </Box>
                </Box>
                <Box>
                    <Box>
                        {renderTextWithIcon(
                            <BadgeIcon />,
                            truncateString(queryInfo.sessionUser, 35),
                            'User',
                            1,
                            'info'
                        )}
                    </Box>
                    <Box>
                        {renderTextWithIcon(
                            <DevicesIcon />,
                            truncateString(queryInfo.sessionSource, 35),
                            'Source',
                            1,
                            'info'
                        )}
                    </Box>
                    <Box>
                        {renderTextWithIcon(
                            <DownloadingIcon />,
                            queryInfo.queryDataEncoding ? 'spooled ' + queryInfo.queryDataEncoding : 'non-spooled',
                            'Protocol encoding',
                            1,
                            'info'
                        )}
                    </Box>
                    <Box>
                        {renderTextWithIcon(
                            <GroupsIcon />,
                            truncateString(queryInfo.resourceGroupId ? queryInfo.resourceGroupId.join('.') : 'n/a', 35),
                            'Resource group',
                            1,
                            'info'
                        )}
                    </Box>
                </Box>
                <Grid container spacing={3}>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <CheckCircleIcon />,
                            queryInfo.queryStats.completedDrivers.toString(),
                            'Complete splits',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <PlayCircleIcon />,
                            (queryInfo.state === 'FINISHED' || queryInfo.state === 'FAILED'
                                ? 0
                                : queryInfo.queryStats.runningDrivers
                            ).toString(),
                            'Running splits',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <NotStartedIcon />,
                            (queryInfo.state === 'FINISHED' || queryInfo.state === 'FAILED'
                                ? 0
                                : queryInfo.queryStats.queuedDrivers
                            ).toString(),
                            'Queued splits',
                            1
                        )}
                    </Grid>
                    {queryInfo.retryPolicy === 'TASK' && (
                        <Grid size={{ xs: 3 }}>
                            {renderTextWithIcon(
                                <HighlightOff />,
                                queryInfo.queryStats.failedTasks.toString(),
                                'Failed tasks',
                                1
                            )}
                        </Grid>
                    )}
                </Grid>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <HourglassEmptyIcon />,
                            safeGetQueuedTime(queryInfo),
                            'Time spent queued before execution',
                            1,
                            safeIsQueuedState(queryInfo) ? 'warning' : 'inherit'
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <HistoryToggleOffIcon />,
                            queryInfo.queryStats.executionTime.toString(),
                            'Wall time spent executing the query (not including queued time)',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <QueryBuilderIcon />,
                            queryInfo.queryStats.elapsedTime.toString(),
                            'Total query wall time (queued + execution)',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <AvTimerIcon />,
                            queryInfo.queryStats.totalCpuTime.toString(),
                            'CPU time spent by this query',
                            1
                        )}
                    </Grid>
                </Grid>
                <Grid container spacing={3}>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <Memory />,
                            parseAndFormatDataSize(queryInfo.queryStats.totalMemoryReservation),
                            'Current total reserved memory',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <BrokenImageIcon />,
                            parseAndFormatDataSize(queryInfo.queryStats.peakTotalMemoryReservation),
                            'Peak total memory',
                            1
                        )}
                    </Grid>
                    <Grid size={{ xs: 3 }}>
                        {renderTextWithIcon(
                            <FunctionsIcon />,
                            formatDataSizeBytes(queryInfo.queryStats.cumulativeUserMemory / 1000.0),
                            'Cumulative user memory',
                            1
                        )}
                    </Grid>
                </Grid>
            </Grid>
            <Grid size={{ xs: 12, lg: 8 }}>
                <Stack flex={1} spacing={1}>
                    <QueryProgressBar queryInfoBase={queryInfo} />
                    {queryInfo.state === 'FAILED' && (
                        <Alert
                            severity="error"
                            icon={<ErrorIcon />}
                            action={
                                <Tooltip title="Copy error summary">
                                    <IconButton
                                        aria-label="copy error"
                                        color="inherit"
                                        size="small"
                                        onClick={() => {
                                            copyToClipboard(buildErrorSummaryText(queryInfo))
                                        }}
                                    >
                                        <ContentCopyIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            }
                            sx={{ mb: 1 }}
                        >
                            <Box display="flex" alignItems="center" flexWrap="wrap" gap={1}>
                                <Chip
                                    label={safeGetErrorType(queryInfo)}
                                    size="small"
                                    color="error"
                                    variant="outlined"
                                />
                                {safeGetErrorCodeName(queryInfo) && (
                                    <Chip
                                        label={safeGetErrorCodeName(queryInfo)}
                                        size="small"
                                        color="error"
                                        variant="filled"
                                    />
                                )}
                            </Box>
                        </Alert>
                    )}
                    {safeIsRunningAndFullyBlocked(queryInfo) && (
                        <Alert severity="warning" sx={{ mb: 1 }}>
                            <Typography variant="body2">
                                <strong>BLOCKED</strong>
                                {(() => {
                                    const blockedReasons = safeGetBlockedReasons(queryInfo)
                                    if (blockedReasons.length > 0) {
                                        return <span>: {blockedReasons.join(', ')}</span>
                                    }
                                    return null
                                })()}
                            </Typography>
                        </Alert>
                    )}
                    <Grid container>
                        <Grid
                            key={queryInfo.queryId}
                            display="flex"
                            flexGrow={1}
                            alignItems="flex-start"
                            sx={{
                                width: '100%',
                            }}
                        >
                            <CodeBlock
                                language="sql"
                                code={stripQueryTextWhitespace(queryInfo.queryTextPreview)}
                                height="158px"
                                noBottomBorder
                            />
                        </Grid>
                    </Grid>
                </Stack>
            </Grid>
        </Grid>
    )
}
