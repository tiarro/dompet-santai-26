import { computed, ref, watch, type Ref } from 'vue'
import { editRupiahInput, formatRupiahInput, parseRupiahInput } from '~/utils/rupiahInput'

const integerText = /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/

export function useRupiahInput(model: Ref<string>, invalid = ref(false), formattedModel = false) {
  const display = computed(() => {
    const digits = parseRupiahInput(model.value)
    return digits === null ? '' : formatRupiahInput(digits)
  })

  function reject(input: HTMLInputElement) {
    input.value = display.value
    invalid.value = true
  }

  function update(input: HTMLInputElement, raw: string, caret: number) {
    const result = editRupiahInput(raw, caret)
    if (!result || (input.maxLength >= 0 && result.display.length > input.maxLength)) { reject(input); return }
    invalid.value = false
    model.value = formattedModel ? result.display : result.digits
    input.value = result.display
    input.setSelectionRange(result.caret, result.caret)
  }

  function beforeInput(event: InputEvent) {
    const input = event.target as HTMLInputElement
    if (event.inputType?.startsWith('insert') && event.data && !integerText.test(event.data)) {
      event.preventDefault()
      reject(input)
      return
    }
    // Delete the adjacent digit as well when the caret sits next to a grouping dot.
    const start = input.selectionStart
    if (start == null || start !== input.selectionEnd) return
    let index: number
    if (event.inputType === 'deleteContentBackward' && input.value[start - 1] === '.') index = start - 2
    else if (event.inputType === 'deleteContentForward' && input.value[start] === '.') index = start + 1
    else return
    event.preventDefault()
    update(input, input.value.slice(0, index) + input.value.slice(index + 1), index < start ? start - 1 : start)
  }

  function onInput(event: Event) {
    const input = event.target as HTMLInputElement
    const insertion = event as InputEvent
    const inserting = insertion.inputType?.startsWith('insert')
    const checkWholeValue = !insertion.inputType || (inserting && insertion.data == null)
    // Fallback for autofill, IME, drop or browsers without cancellable beforeinput.
    if (!/^[\d.]*$/.test(input.value)
      || (inserting && insertion.data != null && !integerText.test(insertion.data))
      || (checkWholeValue && input.value !== '' && parseRupiahInput(input.value) === null)) {
      reject(input)
      return
    }
    update(input, input.value, input.selectionStart ?? input.value.length)
  }

  function onPaste(event: ClipboardEvent) {
    if (!event.clipboardData) return
    event.preventDefault()
    const input = event.target as HTMLInputElement
    const inserted = parseRupiahInput(event.clipboardData.getData('text'))
    if (inserted === null) { reject(input); return }
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? start
    update(input, input.value.slice(0, start) + inserted + input.value.slice(end), start + inserted.length)
  }

  watch(model, () => { invalid.value = false })
  return { display, invalid, beforeInput, onInput, onPaste }
}
