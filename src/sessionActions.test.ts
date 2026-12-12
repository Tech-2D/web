import {afterEach,expect,it,vi} from 'vitest'
const mocks=vi.hoisted(()=>({native:vi.fn(),pending:vi.fn(),confirm:vi.fn()}))
vi.mock('firebase/auth',()=>({signOut:mocks.native}))
vi.mock('./queuedWrites',()=>({queuedWrites:{pending:mocks.pending}}))
vi.mock('./confirmAction',()=>({confirmAction:mocks.confirm}))
import {signOut} from './sessionActions'
afterEach(()=>vi.clearAllMocks())
it('does not discard pending drafts when the user cancels account switching',async()=>{
  mocks.pending.mockReturnValue([{pending:1}]);mocks.confirm.mockResolvedValue(false)
  await signOut({} as never)
  expect(mocks.confirm).toHaveBeenCalled();expect(mocks.native).not.toHaveBeenCalled()
})
it('allows account switching only after explicit confirmation of pending drafts',async()=>{
  mocks.pending.mockReturnValue([{pending:1}]);mocks.confirm.mockResolvedValue(true)
  await signOut({} as never);expect(mocks.native).toHaveBeenCalledTimes(1)
})
it('does not interrupt signing out when there are no pending writes',async()=>{
  mocks.pending.mockReturnValue([])
  await signOut({} as never);expect(mocks.confirm).not.toHaveBeenCalled();expect(mocks.native).toHaveBeenCalledTimes(1)
})
