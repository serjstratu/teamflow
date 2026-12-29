import { parseTaskLabelIds } from './task-label-ids.js'

describe('parseTaskLabelIds', () => {
    describe('when the value is valid', () => {
        it('should return an array of label IDs', () => {
            expect(parseTaskLabelIds(['label-1', 'label-2'])).toEqual([
                'label-1',
                'label-2',
            ])
        })

        it('should return an empty array when no labels are provided', () => {
            expect(parseTaskLabelIds([])).toEqual([])
        })

        it('should trim whitespace from label IDs', () => {
            expect(parseTaskLabelIds([' label-1 ', ' label-2 '])).toEqual([
                'label-1',
                'label-2',
            ])
        })

        it('should preserve the order of label IDs', () => {
            expect(parseTaskLabelIds(['label-3', 'label-1', 'label-2'])).toEqual([
                'label-3',
                'label-1',
                'label-2',
            ])
        })
    })
})